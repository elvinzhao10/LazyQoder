'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const pluginRoot = path.resolve(__dirname, '..');
const hook = path.join(pluginRoot, 'scripts/hooks/session-start.sh');

function project(t) {
  const cwd = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'qoder-startup-output-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

function invoke(cwd, source, root = pluginRoot) {
  return spawnSync('bash', [hook], {
    cwd,
    input: JSON.stringify({ cwd, source, session_id: 'session-start-output-test', hook_event_name: 'SessionStart' }),
    env: { ...process.env, QODER_PLUGIN_ROOT: root, LAZYQODER_MCP_MODE: 'orchestrated' },
    encoding: 'utf8',
    timeout: 20000,
  });
}

for (const source of ['startup', 'resume', 'compact']) {
  test(`${source} keeps real package validation and useful context without its success checklist`, (t) => {
    const cwd = project(t);
    fs.writeFileSync(path.join(cwd, 'qoder.md'), 'Project memory\n');
    fs.mkdirSync(path.join(cwd, '.qoder/rules'), { recursive: true });
    fs.writeFileSync(path.join(cwd, '.qoder/rules/project.md'), 'Project rules\n');
    const run = path.join(cwd, '.lazyqoder/runs/active');
    fs.mkdirSync(run, { recursive: true });
    fs.writeFileSync(path.join(run, 'state.json'), JSON.stringify({ status: 'active', plan_name: 'Keep context', progress: { completed: 1, total: 3 } }));

    const result = invoke(cwd, source);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^PACKAGE_READINESS=full$/m);
    assert.match(result.stdout, /^READINESS_SCOPE=package-ready$/m);
    assert.match(result.stdout, /^SESSIONSTART_READINESS=full$/m);
    assert.match(result.stdout, /Host activation, runtime loading, and MCP status remain unchecked/);
    assert.doesNotMatch(result.stdout, /^PASS |Package Readiness Check|^next \(/m);
    assert.match(result.stdout, /Project memory found/);
    assert.match(result.stdout, /Project rules loaded/);
    assert.match(result.stdout, /Active run found: Keep context \(status: active, progress: 1\/3\)/);
    assert.match(result.stdout, /Run \/lazyqoder:qoder-start-work/);
  });
}

for (const scenario of [
  { name: 'failed validation', output: 'FAIL package: missing required file\nPACKAGE_READINESS=failed', code: 1, status: 1, marker: 'failed reason=package-readiness-failed', channel: 'stderr' },
  { name: 'missing readiness marker', output: 'Unexpected checker diagnostic', code: 0, status: 1, marker: 'failed reason=missing-package-readiness-result', channel: 'stdout' },
  { name: 'degraded fallback', output: 'DEGRADED skills: manual fallback\nPACKAGE_READINESS=degraded\nREADINESS_SCOPE=manual-skills-mcp-fallback', code: 0, status: 0, marker: 'degraded', channel: 'stdout' },
]) {
  test(`${scenario.name} preserves readiness and checker diagnostics`, (t) => {
    const cwd = project(t);
    const root = path.join(cwd, 'plugin');
    fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(root, 'scripts/lazyqoder-load-check.sh'), `#!/usr/bin/env bash\ncat <<'DIAGNOSTIC'\n${scenario.output}\nDIAGNOSTIC\nexit ${scenario.code}\n`);

    const result = invoke(cwd, 'startup', root);

    assert.equal(result.status, scenario.status, result.stderr);
    assert.ok(result[scenario.channel].includes(scenario.output), result[scenario.channel]);
    assert.ok((result.stdout + result.stderr).includes(`SESSIONSTART_READINESS=${scenario.marker}`));
  });
}
