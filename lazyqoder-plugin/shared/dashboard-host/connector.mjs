#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { accessSync, constants, lstatSync, realpathSync } from 'node:fs';
import { delimiter, dirname, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const usage = 'Usage: node connector.mjs --project-root <absolute project directory>';

try {
  const [option, project, ...extra] = process.argv.slice(2);
  if (option !== '--project-root' || !project || !isAbsolute(project) || extra.length) throw new Error(usage);
  if (!lstatSync(project).isDirectory()) throw new Error('Project root must be a directory, not a symlink.');
  const root = realpathSync(project);
  const shell = '/bin/bash';
  accessSync(shell, constants.X_OK);
  const resolver = fileURLToPath(new URL('../../mcp/status-dashboard/python-runtime.sh', import.meta.url));
  const python = execFileSync(shell, [resolver], { encoding: 'utf8', timeout: 5000 }).replace(/\r?\n$/, '');
  const launcher = fileURLToPath(new URL('../../mcp/status-dashboard/server.sh', import.meta.url));
  accessSync(launcher, constants.R_OK);
  const runtimePath = [...new Set([dirname(process.execPath), dirname(python), '/usr/bin', '/bin', '/usr/sbin', '/sbin'])];
  if (runtimePath.some(directory => directory.includes(delimiter))) throw new Error('Runtime paths cannot contain the PATH separator.');
  const name = 'lazyqoder-dashboard-' + createHash('sha256').update(root).digest('hex').slice(0, 12);
  const connector = { type: 'stdio', command: shell, args: [launcher, '--project-connector'],
    env: { CWD: root, QODER_PROJECT_DIR: root, QODER_PLUGIN_ROOT: fileURLToPath(new URL('../..', import.meta.url)),
      LAZYQODER_MCP_MODE: 'direct', LAZYQODER_PYTHON: python, PATH: runtimePath.join(delimiter), PYTHONDONTWRITEBYTECODE: '1' } };
  process.stdout.write(JSON.stringify({ mcpServers: { [name]: connector } }, null, 2) + '\n');
} catch (error) {
  process.stderr.write(`LazyQoder dashboard connector: ${error.message}\n`);
  process.exitCode = 2;
}
