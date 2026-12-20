import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const host = fileURLToPath(new URL('../', import.meta.url));
const uri = 'ui://lazyqoder/dashboard-launcher';
const mime = 'text/html;profile=mcp-app';
const capabilities = { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: [mime] } } };
const request = (id, method, params = {}) => ({ jsonrpc: '2.0', id, method, params });
const initialize = caps => request(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: caps });
const projectId = 'project:app';
const open = extra => request(3, 'tools/call', { name: 'open_dashboard', arguments: { project_id: projectId, ...extra } });
const service = action => request(4, 'tools/call', { name: 'dashboard_service', arguments: { action, project_id: projectId } });
const toolValue = response => {
  assert.equal(response.error, undefined, JSON.stringify(response.error));
  return JSON.parse(response.result.content[0].text);
};

function fixture(t, versionedPythonOnly = false) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'lazyqoder app '));
  const project = join(root, 'bound project');
  const ambient = join(root, 'ambient project');
  mkdirSync(project); mkdirSync(ambient);
  const options = { cwd: ambient, encoding: 'utf8', timeout: 30000,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } };
  const binding = ['--project-root', project, '--project-id', projectId];
  const node = args => execFileSync(process.execPath, args, options);
  t.after(() => {
    try { if (existsSync(join(project, '.lazyqoder'))) node([join(host, 'cli.mjs'), 'stop', ...binding]); }
    finally { rmSync(root, { recursive: true, force: true }); }
  });
  const exportArgs = [join(host, 'connector.mjs'), '--project-root', project];
  let config = Object.values(JSON.parse(node(exportArgs)).mcpServers)[0];
  if (versionedPythonOnly) {
    const bin = join(root, 'export bin');
    mkdirSync(bin);
    const python = realpathSync(config.env.LAZYQODER_PYTHON);
    const quotedPython = "'" + python.replaceAll("'", "'\\''") + "'";
    writeFileSync(join(bin, 'python3.12'), `#!/bin/sh\nexec ${quotedPython} "$@"\n`, { mode: 0o755 });
    const legacyPython = process.env.DASHBOARD_TEST_LEGACY_PYTHON;
    if (legacyPython) symlinkSync(legacyPython, join(bin, 'python3'));
    else writeFileSync(join(bin, 'python3'), '#!/bin/sh\nexit 93\n', { mode: 0o755 });
    const env = { ...options.env, PATH: bin, PYTHONOPTIMIZE: '1' };
    delete env.LAZYQODER_PYTHON;
    config = Object.values(JSON.parse(execFileSync(process.execPath, exportArgs, { ...options, env })).mcpServers)[0];
    assert.equal(realpathSync(config.env.LAZYQODER_PYTHON), python);
  }
  return { project, ambient, init: () => node([join(host, 'project.mjs'), 'init', ...binding, '--actor', 'test:app']),
    call: (messages, scoped = true) => execFileSync(config.command, scoped ? config.args : config.args.slice(0, 1), {
      ...options, env: { ...(versionedPythonOnly ? { HOME: root } : options.env), ...config.env },
      input: messages.map(JSON.stringify).join('\n') + '\n',
    }).trim().split('\n').map(JSON.parse) };
}

test('only a negotiated project connector exposes the launcher and inline resource', t => {
  // Given: the exported project-bound connector and supported Apps capability.
  const f = fixture(t);
  // When: discovery and resource requests traverse the real stdio launcher.
  const [init, tools, list, resource, unknown, denied] = f.call([
    initialize(capabilities), request(2, 'tools/list'), request(3, 'resources/list'),
    request(4, 'resources/read', { uri }), request(5, 'resources/read', { uri: 'ui://elsewhere/page' }),
    request(6, 'tools/call', { name: 'project', arguments: {} }),
  ]);
  // Then: the resource binds only a model-invoked, inline project launcher.
  assert.equal(init.result.protocolVersion, '2024-11-05');
  assert.deepEqual(init.result.capabilities.extensions, capabilities.extensions);
  assert.deepEqual(tools.result.tools.map(tool => tool.name), ['dashboard_service', 'open_dashboard']);
  assert.deepEqual(tools.result.tools[1]._meta, { ui: { resourceUri: uri, visibility: ['model'] } });
  assert.deepEqual(Object.keys(tools.result.tools[1].inputSchema.properties), ['project_id']);
  assert.equal(list.result.resources[0].uri, uri);
  const content = resource.result.contents[0];
  assert.equal(content.uri, uri); assert.equal(content.mimeType, mime);
  assert.deepEqual(content._meta, { ui: { csp: {}, permissions: {} },
    'qoder/ui': { availableDisplayModes: ['inline'], preferredDisplayMode: 'inline' } });
  assert.equal(content.text, readFileSync(new URL('../../../mcp/status-dashboard/dashboard-launcher.html', import.meta.url), 'utf8'));
  assert.equal(unknown.error.code, -32602); assert.equal(denied.error.code, -32602);
  assert.equal(existsSync(join(f.project, '.lazyseries')), false);
});

test('absent, malformed, and mismatched negotiation preserve the plain project connector', t => {
  // Given: clients that do not advertise the exact Apps MIME type.
  const f = fixture(t);
  const unsupported = [{}, null, [], { extensions: null },
    { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: 'text/html;profile=mcp-app' } } },
    { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: ['text/html'] } } }];
  for (const caps of unsupported) {
    // When: an earlier negotiated session is reinitialized without support.
    const [, init, tools, deniedOpen, deniedResource] = f.call([
      initialize(capabilities), initialize(caps), request(2, 'tools/list'), open(), request(4, 'resources/read', { uri }),
    ]);
    // Then: no resource capability, UI tool, or callable launcher survives.
    assert.deepEqual(init.result.capabilities, { tools: {} });
    assert.deepEqual(tools.result.tools.map(tool => tool.name), ['dashboard_service']);
    assert.equal(deniedOpen.error.code, -32602); assert.equal(deniedResource.error.code, -32602);
  }
});

test('the ordinary all-tools launcher ignores Apps negotiation', t => {
  // Given: the same launcher without --project-connector.
  const f = fixture(t);
  // When: a capable client initializes it.
  const [init, tools, denied] = f.call([initialize(capabilities), request(2, 'tools/list'), open()], false);
  // Then: the existing seven tools and plain protocol remain unchanged.
  assert.deepEqual(init.result.capabilities, { tools: {} });
  assert.deepEqual(tools.result.tools.map(tool => tool.name), ['show_run_status', 'show_task_graph',
    'show_verification_matrix', 'show_pending_approvals', 'dashboard_service', 'copy_task_context', 'project', 'visualize']);
  assert.equal(denied.error.code, -32603);
});

test('negotiated open keeps the exported versioned Python, reuses the bound service and stops cleanly', async t => {
  // Given: an initialized private project, with a different ambient working directory.
  const f = fixture(t, true); f.init();
  // When: the real negotiated tool starts and reopens its service.
  const [, opened, reopened, status] = f.call([initialize(capabilities), open(), open(), service('status')]);
  // Then: the card carries a relative file locator; the lifecycle remains bound and authenticated.
  assert.equal(opened.error, undefined);
  assert.deepEqual(Object.keys(opened.result).sort(), ['_meta', 'content', 'structuredContent']);
  assert.deepEqual(Object.keys(opened.result.structuredContent).sort(), ['credential_file', 'scope', 'url']);
  const { url, scope, credential_file } = opened.result.structuredContent;
  assert.match(url, /^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}\/?$/);
  assert.ok(Number(new URL(url).port) <= 65535); assert.equal(scope, 'project');
  assert.deepEqual(reopened.result, opened.result);
  assert.deepEqual(Object.keys(status.result), ['content']);
  const running = toolValue(status);
  assert.equal(running.identity.projectRoot, f.project); assert.equal(running.identity.runId, null);
  assert.match(credential_file, /^\.lazyqoder\/dashboard\/[a-f0-9]{64}\/credential$/);
  assert.equal(join(f.project, credential_file), running.credential_file);
  const secret = readFileSync(running.credential_file, 'utf8').trim();
  for (const sensitive of [secret, running.credential_file, f.project, f.ambient]) {
    assert.equal(JSON.stringify(opened).includes(sensitive), false);
  }
  assert.equal((await fetch(new URL('/api/project', url), { signal: AbortSignal.timeout(5000) })).status, 401);
  const session = await fetch(new URL('/api/session', url), {
    method: 'POST', headers: { origin: new URL(url).origin, 'content-type': 'application/json', 'x-dashboard-bootstrap': secret },
    body: '{}', signal: AbortSignal.timeout(5000),
  });
  assert.equal(session.status, 200, await session.clone().text());
  const { token } = await session.json();
  const snapshot = await fetch(new URL('/api/project', url), {
    headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000),
  });
  assert.equal(snapshot.status, 200);
  assert.equal(existsSync(join(f.ambient, '.lazyseries')), false);
  const stopped = toolValue(f.call([service('stop')])[0]);
  assert.equal(stopped.cleanup, 'verified-absent');
  assert.equal(stopped.pid, running.identity.pid);
  assert.equal(stopped.port, running.identity.port);
});

test('launcher rejects missing project records, wrong project identity, and scope overrides', t => {
  // Given: the negotiated connector, initially without a project record.
  const f = fixture(t);
  assert.ok(f.call([initialize(capabilities), open()])[1].error);
  assert.equal(existsSync(join(f.project, '.lazyseries')), false);
  f.init();
  // When: callers attempt to cross the binding or add undeclared scope.
  const overrides = [{ project_id: 'project:other' }, { run_id: 'run-a' }, { project_root: f.ambient },
    { port: 12345 }, { project_id: '' }, { project_id: 42 }];
  const responses = f.call([initialize(capabilities), ...overrides.map(open), service('status')]);
  // Then: all requests fail and no service starts.
  for (const response of responses.slice(1, -1)) assert.ok(response.error, JSON.stringify(response));
  assert.equal(toolValue(responses.at(-1)).status, 'stopped');
});


test('a mismatched repository owner cannot be bypassed by the UI tool', t => {
  // Given: a project whose owner no longer matches the repository registry.
  const f = fixture(t); f.init();
  const ownerPath = join(f.project, '.lazyqoder/project/owner.json');
  const owner = JSON.parse(readFileSync(ownerPath, 'utf8'));
  writeFileSync(ownerPath, JSON.stringify({ ...owner, repository_key: 'repo:other' }));
  // When: the negotiated launcher attempts to open it.
  const [, opened, status] = f.call([initialize(capabilities), open(), service('status')]);
  // Then: authority rejects the open and no service is started.
  assert.ok(opened.error);
  assert.equal(toolValue(status).status, 'stopped');
});
