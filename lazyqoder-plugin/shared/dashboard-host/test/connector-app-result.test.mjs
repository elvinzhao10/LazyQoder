import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const helper = readFileSync(new URL('../../../mcp/status-dashboard/dashboard-app.sh', import.meta.url), 'utf8');
const source = helper.match(/python3 - "\$ID_JSON" "\$result" "\$DASHBOARD_APP_URI" <<'PYEOF'\n([\s\S]*?)\nPYEOF/)[1];
const locator = `.lazyqoder/dashboard/${'a'.repeat(64)}/credential`;
const url = 'http://127.0.0.1:12345';
const project = '/workspace/project';
const result = credential_file => JSON.parse(execFileSync('python3', ['-', '1',
  JSON.stringify({ url, credential_file }), 'ui://lazyqoder/dashboard-launcher'],
{ input: source, encoding: 'utf8' }));

test('the service result projects only its strict workspace-relative credential suffix', () => {
  // Given: the service output containing an absolute protected-file location.
  const credential = `${project}/${locator}`;
  // When: the actual launcher result transformer consumes it.
  const response = result(credential);
  // Then: only the suffix crosses the launcher boundary.
  assert.deepEqual(response.result.structuredContent, { url, scope: 'project', credential_file: locator });
  assert.equal(JSON.stringify(response).includes(project), false);
});

test('invalid service credential locations fail without a launcher payload', () => {
  // Given: missing, relative, foreign, malformed, or traversal-bearing service locations.
  const invalid = [undefined, null, '', locator, `../${locator}`, `${project}/${locator}\n`,
    `${project}/${locator}/`, `${project}/${locator}/../credential`,
    `${project}/${locator.replace('.lazyqoder', '.lazytrae')}`,
    `${project}/${locator.replace('a'.repeat(64), 'A'.repeat(64))}`,
    `${project}/${locator.replace('a'.repeat(64), 'a'.repeat(63))}`];
  for (const candidate of invalid) {
    // When: the real transformation runs on the malformed result.
    const response = result(candidate);
    // Then: an internal error replaces the launcher payload.
    assert.equal(response.error.code, -32603);
    assert.equal(response.result, undefined);
  }
});
