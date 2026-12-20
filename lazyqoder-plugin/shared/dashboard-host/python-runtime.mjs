import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ServiceError } from './service-files.mjs';

const resolver = fileURLToPath(new URL('../../mcp/status-dashboard/python-runtime.sh', import.meta.url));

export function configurePython(explicit) {
  if (process.env.LAZYSERIES_PROJECT_PYTHON) return;
  try {
    process.env.LAZYSERIES_PROJECT_PYTHON = execFileSync('/bin/bash', [resolver], {
      encoding: 'utf8',
      env: explicit ? { ...process.env, LAZYQODER_PYTHON: explicit } : process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 5000,
    }).trim();
  } catch {
    throw new ServiceError('PYTHON_RUNTIME_UNAVAILABLE');
  }
}
