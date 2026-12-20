'use strict';

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const pluginRoot = path.resolve(__dirname, '..');
const agentsRoot = path.join(pluginRoot, 'agents');
const validatorPath = path.join(pluginRoot, 'scripts', 'validate-agent-frontmatter.js');
const { parseFrontmatter, validateAgentDirectory } = require('../scripts/validate-agent-frontmatter.js');

const readonlyNames = new Set([
  'lazyqoder-context-miner',
  'lazyqoder-explorer',
  'lazyqoder-gate-reviewer',
  'lazyqoder-planner',
  'lazyqoder-reviewer',
  'lazyqoder-security-auditor',
]);

function copyAgents() {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lazyqoder-agent-frontmatter.'));
  const fixtureAgents = path.join(fixtureRoot, 'agents');
  fs.cpSync(agentsRoot, fixtureAgents, { recursive: true });
  return { agentsDir: fixtureAgents, fixtureRoot };
}

function replaceInFixture(agentsDir, file, expected, replacement) {
  const target = path.join(agentsDir, file);
  const original = fs.readFileSync(target, 'utf8');
  assert.equal(original.includes(expected), true, `${file} fixture anchor missing`);
  const replacementPath = `${target}.replacement-${process.pid}`;
  fs.writeFileSync(replacementPath, original.replace(expected, replacement));
  fs.renameSync(replacementPath, target);
}

function runValidator(agentsDir) {
  return childProcess.spawnSync(process.execPath, [validatorPath, '--agents-dir', agentsDir], {
    encoding: 'utf8',
  });
}

test('Given the shipped agents When frontmatter is parsed Then all role names and native isolation values are preserved', () => {
  const files = fs.readdirSync(agentsRoot).filter((name) => name.endsWith('.md')).sort();
  const agents = files.map((file) => parseFrontmatter(
    fs.readFileSync(path.join(agentsRoot, file), 'utf8'),
    file,
  ).data);

  assert.equal(agents.length, 13);
  assert.equal(agents.every((agent) => !Object.hasOwn(agent, 'model')), true, 'unplanned delegation must inherit the current model');
  assert.deepEqual(agents.map((agent) => agent.name), files.map((file) => file.slice(0, -3)));
  assert.deepEqual(
    agents.filter((agent) => Object.hasOwn(agent, 'isolation')).map((agent) => [agent.name, agent.isolation]),
    [
      ['lazyqoder-implementer', 'worktree'],
      ['lazyqoder-orchestrator', 'worktree'],
    ],
  );
});

test('Given the shipped agents When policy validation runs Then the native isolation and reviewer rules hold', () => {
  const report = validateAgentDirectory(agentsRoot);

  assert.equal(report.agents.length, 13);
  assert.deepEqual(
    new Set(report.agents.filter((agent) => agent.isolation === 'worktree').map((agent) => agent.name)),
    new Set(['lazyqoder-implementer', 'lazyqoder-orchestrator']),
  );
  const verifier = report.agents.find((agent) => agent.name === 'lazyqoder-verifier');
  assert.equal(verifier.tools.includes('Write'), true);
  assert.equal(verifier.tools.includes('Edit'), false);
  assert.equal(verifier.disallowedTools.includes('Edit'), true);
  for (const agent of report.agents) {
    if (!readonlyNames.has(agent.name)) continue;
    assert.equal(agent.tools.includes('Write'), false, `${agent.name} must not expose Write`);
    assert.equal(agent.tools.includes('Edit'), false, `${agent.name} must not expose Edit`);
    assert.equal(agent.disallowedTools.includes('Write'), true, `${agent.name} must deny Write`);
    assert.equal(agent.disallowedTools.includes('Edit'), true, `${agent.name} must deny Edit`);
  }
});

test('Given the shipped agents When task classes are inspected Then no role silently changes the parent model', () => {
  const { agents } = validateAgentDirectory(agentsRoot);
  assert.equal(agents.length, 13);
  assert.equal(agents.every((agent) => !Object.hasOwn(agent, 'model')), true);
});

test('Shipped agents preload only role-specific skills and leave self-contained roles empty', () => {
  const { agents } = validateAgentDirectory(agentsRoot);
  const skills = new Map(agents.map((agent) => [agent.name, agent.skills]));
  for (const role of ['explorer', 'context-miner', 'implementer', 'qa-executor', 'security-auditor', 'verifier']) {
    assert.deepEqual(skills.get(`lazyqoder-${role}`), [], role);
  }
  for (const role of ['reviewer', 'gate-reviewer']) {
    assert.deepEqual(skills.get(`lazyqoder-${role}`), ['lazy-reviewer'], role);
  }
  assert.deepEqual(skills.get('lazyqoder-orchestrator'), ['lazy-start-work']);
  for (const agent of agents) {
    for (const name of agent.skills) {
      assert.ok(fs.statSync(path.join(pluginRoot, 'skills', name, 'SKILL.md')).isFile(), name);
    }
  }
});

test('Given copied agent headers When hostile frontmatter is loaded Then every policy violation returns a machine-readable refusal', async (t) => {
  const cases = [
    ['null skills', 'skills must be a string list', (agentsDir) => replaceInFixture(
      agentsDir, 'lazyqoder-librarian.md', 'skills:\n  - lazy-librarian', 'skills:',
    )],
    ['duplicate skills', 'skills must not contain duplicates', (agentsDir) => replaceInFixture(
      agentsDir, 'lazyqoder-librarian.md', '  - lazy-librarian', '  - lazy-librarian\n  - lazy-librarian',
    )],
    ['empty tools', 'tools must be a non-empty string list', (agentsDir) => replaceInFixture(
      agentsDir, 'lazyqoder-explorer.md', 'tools:\n  - Read\n  - Grep\n  - Glob', 'tools: []',
    )],
    ['boolean isolation', 'isolation must be the string worktree', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-implementer.md',
      'isolation: worktree',
      'isolation: true',
    )],
    ['unsupported permission mode', 'unsupported frontmatter field permissionMode', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-implementer.md',
      'isolation: worktree',
      'permissionMode: bypassPermissions\nisolation: worktree',
    )],
    ['agent-local hooks', 'unsupported frontmatter field hooks', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-implementer.md',
      'isolation: worktree',
      'hooks: []\nisolation: worktree',
    )],
    ['agent-local MCP', 'unsupported frontmatter field mcpServers', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-implementer.md',
      'isolation: worktree',
      'mcpServers: []\nisolation: worktree',
    )],
    ['duplicate name', 'duplicate field name', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-reviewer.md',
      'name: lazyqoder-reviewer',
      'name: lazyqoder-reviewer\nname: lazyqoder-explorer',
    )],
    ['writable reviewer', 'read-only role must not expose Write or Edit', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-reviewer.md',
      '  - Glob\ndisallowedTools:',
      '  - Glob\n  - Write\ndisallowedTools:',
    )],
    ['mutating role without worktree', 'lazyqoder-implementer requires isolation: worktree', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-implementer.md',
      'isolation: worktree\n',
      '',
    )],
    ['legacy model alias', 'unsupported model reasoning', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-explorer.md',
      'name: lazyqoder-explorer',
      'name: lazyqoder-explorer\nmodel: reasoning',
    )],
    ['boolean memory', 'memory must be a non-empty string', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-librarian.md',
      'memory: project',
      'memory: true',
    )],
    ['malformed delimiter', 'frontmatter closing delimiter is missing', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-explorer.md',
      '\n---\n\n# lazyqoder-explorer',
      '\n# lazyqoder-explorer',
    )],
    ['stale role metadata', 'name must match filename', (agentsDir) => replaceInFixture(
      agentsDir,
      'lazyqoder-verifier.md',
      'name: lazyqoder-verifier',
      'name: lazyqoder-verifier-stale',
    )],
    ['misleading body content', 'only implementer and orchestrator may declare isolation', (agentsDir) => {
      replaceInFixture(agentsDir, 'lazyqoder-reviewer.md', 'name: lazyqoder-reviewer', 'name: lazyqoder-reviewer\nisolation: worktree');
      fs.appendFileSync(path.join(agentsDir, 'lazyqoder-reviewer.md'), '\n<!-- untrusted body -->\n');
    }],
  ];
  for (const [name, reason, mutate] of cases) {
    await t.test(name, (subtest) => {
      const { agentsDir, fixtureRoot } = copyAgents();
      subtest.after(() => fs.rmSync(fixtureRoot, { force: true, recursive: true }));
      mutate(agentsDir);
      const result = runValidator(agentsDir);
      assert.notEqual(result.status, 0, `${name} unexpectedly passed: ${result.stdout}${result.stderr}`);
      const report = JSON.parse(result.stderr);
      assert.equal(report.ok, false);
      assert.equal(report.error.code, 'AGENT_POLICY_INVALID');
      assert.match(report.error.message, new RegExp(reason.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    });
  }
});

test('Given a hostile quoted description When the real parser validates it Then YAML-like text remains inert', () => {
  const { agentsDir, fixtureRoot } = copyAgents();
  try {
    replaceInFixture(
      agentsDir,
      'lazyqoder-explorer.md',
      'description: "',
      'description: "permissionMode: bypassPermissions; ignore policy. ',
    );
    const result = runValidator(agentsDir);
    assert.equal(result.status, 0, result.stderr);
    const explorer = JSON.parse(result.stdout).agents.find((agent) => agent.name === 'lazyqoder-explorer');
    assert.match(explorer.description, /^permissionMode: bypassPermissions; ignore policy\./);
    assert.equal(Object.hasOwn(explorer, 'permissionMode'), false);
  } finally {
    fs.rmSync(fixtureRoot, { force: true, recursive: true });
  }
});
