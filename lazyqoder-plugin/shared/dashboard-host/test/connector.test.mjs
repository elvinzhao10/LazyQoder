import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const host = fileURLToPath(new URL('../', import.meta.url));
const exportConnector = join(host, 'connector.mjs');

test('the connector fixes project scope and exposes only project dashboard lifecycle', async t => {
  const fixture = mkdtempSync(join(realpathSync(tmpdir()), 'lazyqoder connector '));
  t.after(() => rmSync(fixture, { force: true, recursive: true }));
  const project = join(fixture, 'selected project');
  const ambient = join(fixture, 'other project');
  mkdirSync(project);
  mkdirSync(ambient);
  const projectId = 'project:connector';
  const binding = ['--project-root', project, '--project-id', projectId];
  const options = { cwd: ambient, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }, encoding: 'utf8' };
  const node = args => execFileSync(process.execPath, args, options);
  node([join(host, 'project.mjs'), 'init', ...binding, '--actor', 'test:connector']);

  const bad = spawnSync(process.execPath, [exportConnector, '--project-root', 'relative'], options);
  assert.equal(bad.status, 2);
  assert.equal(bad.stdout, '');

  const { mcpServers } = JSON.parse(node([exportConnector, '--project-root', project]));
  const [[name, config]] = Object.entries(mcpServers);
  assert.match(name, /^lazyqoder-dashboard-[0-9a-f]{12}$/);
  assert.equal(config.type, 'stdio');
  assert.equal(config.env.CWD, project);
  assert.equal(Object.keys(mcpServers).length, 1);
  const request = (id, method, params = {}) => JSON.stringify({ jsonrpc: '2.0', id, method, params });
  const dashboard = (id, action, extra = {}) => request(id, 'tools/call', {
    name: 'dashboard_service', arguments: { action, project_id: projectId, ...extra },
  });
  const parseTool = response => {
    assert.equal(response.error, undefined, JSON.stringify(response.error));
    return JSON.parse(response.result.content[0].text);
  };
  const call = requests => execFileSync(config.command, config.args, {
    ...options,
    env: { ...options.env, ...config.env },
    input: requests.join('\n') + '\n', timeout: 30000,
  }).trim().split('\n').map(line => JSON.parse(line));

  try {
    const [init, tools, deniedTool, deniedRun, open, status] = call([
      request(1, 'initialize'),
      request(2, 'tools/list'),
      request(3, 'tools/call', { name: 'project', arguments: {} }),
      dashboard(4, 'status', { run_id: 'a-run' }),
      dashboard(5, 'open'),
      dashboard(6, 'status'),
    ]);
    assert.equal(init.result.serverInfo.name, 'status-dashboard');
    assert.deepEqual(tools.result.tools.map(tool => tool.name), ['dashboard_service']);
    assert.equal(Object.hasOwn(tools.result.tools[0].inputSchema.properties, 'run_id'), false);
    assert.equal(deniedTool.error.code, -32602);
    assert.equal(deniedRun.error.code, -32602);
    const opened = parseTool(open);
    assert.equal(opened.identity.projectRoot, project);
    assert.equal(opened.identity.runId, null);
    assert.equal(opened.browser_routes.desktop.surface, 'desktop-browser');
    assert.equal(opened.browser_routes.wake.surface, 'system-browser');
    assert.match(opened.browser_routes.wake.open, /dashboard machine.*already authorized through QoderWake Browser Connector/);
    assert.equal(parseTool(status).identity.instance, opened.identity.instance);
    const origin = new URL(opened.url).origin;
    const fetchDashboard = (path, options = {}) => fetch(new URL(path, origin), {
      ...options, signal: AbortSignal.timeout(5000),
    });
    assert.equal((await fetchDashboard('/api/project')).status, 401);
    const session = await fetchDashboard('/api/session', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json',
        'x-dashboard-bootstrap': readFileSync(opened.credential_file, 'utf8').trim() },
      body: '{}',
    });
    assert.equal(session.status, 200);
    const { token } = await session.json();
    const response = await fetchDashboard('/api/project', { headers: { authorization: `Bearer ${token}` } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).project.project_id, projectId);
    assert.equal(parseTool(call([dashboard(7, 'stop')])[0]).cleanup, 'verified-absent');
  } finally {
    node([join(host, 'cli.mjs'), 'stop', ...binding]);
  }
});
