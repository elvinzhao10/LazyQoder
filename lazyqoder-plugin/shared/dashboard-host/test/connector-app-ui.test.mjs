import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const html = readFileSync(new URL('../../../mcp/status-dashboard/dashboard-launcher.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const version = '2026-01-26';
const url = 'http://127.0.0.1:12345';
const credentialFile = `.lazyqoder/dashboard/${'a'.repeat(64)}/credential`;

function page() {
  const sent = []; const timers = new Map(); let timer = 0; let receive; let click; let disconnected = false;
  const elements = Object.fromEntries(['entry', 'address', 'scope', 'status', 'open', 'credential', 'credential-file'].map(id =>
    [id, { hidden: ['entry', 'open', 'credential'].includes(id), value: '', textContent: '', disabled: false,
      addEventListener: (_, callback) => { click = callback; } }]));
  const parent = { postMessage: message => sent.push(JSON.parse(JSON.stringify(message))) };
  const window = { parent, addEventListener: (_, callback) => { receive = callback; } };
  const document = { documentElement: { dataset: {} }, querySelector: () => ({ offsetWidth: 400, offsetHeight: 200 }),
    getElementById: id => elements[id] };
  runInNewContext(script, { window, document,
    setTimeout: callback => { timers.set(++timer, callback); return timer; }, clearTimeout: id => timers.delete(id),
    ResizeObserver: class { observe() {} disconnect() { disconnected = true; } },
  });
  const deliver = (message, origin = 'https://host.invalid', source = parent) => receive({ source, origin, data: { jsonrpc: '2.0', ...message } });
  return { sent, elements, timers, document, deliver, click: () => click({ isTrusted: true }),
    handshake: (hostCapabilities = { openLinks: {} }, protocolVersion = version) => deliver({ id: 1, result: { protocolVersion, hostCapabilities } }),
    result: data => deliver({ method: 'ui/notifications/tool-result', params: { structuredContent: { url, scope: 'project', ...data } } }),
    disconnected: () => disconnected };
}

test('the launcher rejects unsafe addresses and foreign scopes without requesting navigation', () => {
  // Given: a negotiated local launcher.
  const p = page(); p.handshake();
  const unsafe = ['https://127.0.0.1:12345', 'http://localhost:12345', 'http://127.0.0.1:0',
    'http://127.0.0.1:65536', 'http://127.0.0.1:01234', 'http://127.0.0.1:12345/path',
    'http://127.0.0.1:12345?key=secret', 'http://127.0.0.1:12345#secret', 'http://user:secret@127.0.0.1:12345',
    'http://127.0.0.1:12345\n', 'javascript:alert(1)'];
  for (const candidate of unsafe) {
    // When: the host supplies a malformed or nonlocal address.
    p.result({ url: candidate }); p.click();
    // Then: no address or navigation becomes available.
    assert.equal(p.elements.entry.hidden, true); assert.equal(p.elements.address.value, '');
  }
  p.result({ scope: 'run' }); p.click();
  assert.equal(p.elements.entry.hidden, true);
  assert.equal(p.sent.some(message => message.method === 'ui/open-link'), false);
});

test('only the initialized host can supply a usable address', () => {
  // Given: a launcher with its expected parent and origin.
  const p = page(); p.handshake();
  const result = { method: 'ui/notifications/tool-result', params: { structuredContent: { url, scope: 'project' } } };
  // When: another window or origin injects a result.
  p.deliver(result, 'https://host.invalid', {}); p.deliver(result, 'https://other.invalid');
  // Then: the entry stays hidden until the bound host supplies the result.
  assert.equal(p.elements.entry.hidden, true);
  p.result(); assert.equal(p.elements.address.value, url);
  p.click();
  assert.deepEqual(p.sent.at(-1), { jsonrpc: '2.0', id: 2, method: 'ui/open-link', params: { url } });
});

test('missing or malformed link capability leaves a manual address without navigation', () => {
  // Given: hosts without a supported openLinks capability.
  for (const hostCapabilities of [{}, { openLinks: null }, { openLinks: false }, { openLinks: [] }]) {
    const p = page(); p.handshake(hostCapabilities);
    // When: the valid project address arrives and a click is attempted.
    p.result(); p.click();
    // Then: a copyable address remains; no navigation request is emitted.
    assert.equal(p.elements.address.value, url); assert.equal(p.elements.open.hidden, true);
    assert.ok(p.elements.status.textContent.length > 0);
    assert.equal(p.sent.some(message => message.method === 'ui/open-link'), false);
  }
});

test('open-link host refusal and timeout recover the manual browser fallback', () => {
  // Given: a successful handshake and a real user navigation request.
  for (const reply of [{ error: { code: -1 } }, { result: { isError: true } }, null]) {
    const p = page(); p.handshake(); p.result(); p.click();
    assert.equal(p.elements.open.disabled, true);
    // When: navigation is refused or its response deadline expires.
    if (reply) p.deliver({ id: 2, ...reply });
    else for (const callback of p.timers.values()) callback();
    // Then: the address stays available and the UI exits its pending state.
    assert.equal(p.elements.address.value, url); assert.equal(p.elements.open.disabled, false);
    assert.ok(p.elements.status.textContent.length > 0);
    assert.equal(p.sent.filter(message => message.method === 'ui/open-link').length, 1);
  }
});

test('unsupported UI protocol stays inert and teardown cancels pending work', () => {
  // Given: one unsupported handshake and one active negotiated view.
  const unsupported = page(); unsupported.handshake({}, '2025-01-01'); unsupported.result();
  assert.equal(unsupported.sent.length, 1); assert.equal(unsupported.elements.entry.hidden, true);
  const p = page(); p.handshake(); p.result(); p.click();
  // When: the host tears the active view down.
  p.deliver({ id: 9, method: 'ui/resource-teardown' });
  // Then: timers and observer are released, the request is acknowledged, and further input is ignored.
  assert.equal(p.timers.size, 0); assert.equal(p.disconnected(), true);
  assert.deepEqual(p.sent.at(-1), { jsonrpc: '2.0', id: 9, result: {} });
  const count = p.sent.length; p.result(); p.click(); assert.equal(p.sent.length, count);
});

test('a valid locator is shown as text and never added to navigation', () => {
  // Given: the negotiated launcher.
  const p = page(); p.handshake();
  // When: the service supplies the workspace-relative protected file location.
  p.result({ credential_file: credentialFile }); p.click();
  // Then: the location is visible while navigation carries only the loopback URL.
  assert.equal(p.elements.credential.hidden, false);
  assert.equal(p.elements['credential-file'].textContent, credentialFile);
  assert.deepEqual(p.sent.at(-1), { jsonrpc: '2.0', id: 2, method: 'ui/open-link', params: { url } });
});

test('legacy results clear an earlier locator while preserving the copyable address', () => {
  // Given: a launcher displaying a current result.
  const p = page(); p.handshake(); p.result({ credential_file: credentialFile });
  // When: an older result containing only URL and scope is replayed.
  p.result();
  // Then: no stale locator remains and the address is still available.
  assert.equal(p.elements.credential.hidden, true);
  assert.equal(p.elements['credential-file'].textContent, '');
  assert.equal(p.elements.address.value, url);
  assert.ok(p.elements.status.textContent.length > 0);
});

test('malformed locators and error results clear the launcher without navigation', () => {
  const invalid = [null, '', `/workspace/${credentialFile}`, `../${credentialFile}`, credentialFile + '\n',
    credentialFile + '/', credentialFile.replace('.lazyqoder', '.lazytrae'),
    credentialFile.replace('a'.repeat(64), 'A'.repeat(64)), credentialFile.replace('/credential', '/../credential'),
    credentialFile.replace('a'.repeat(64), 'a'.repeat(63))];
  for (const value of invalid) {
    // Given: a visible valid locator.
    const p = page(); p.handshake(); p.result({ credential_file: credentialFile });
    // When: the host replaces it with an invalid locator.
    p.result({ credential_file: value }); p.click();
    // Then: both location and navigation are cleared.
    assert.equal(p.elements.entry.hidden, true);
    assert.equal(p.elements.credential.hidden, true);
    assert.equal(p.elements['credential-file'].textContent, '');
    assert.equal(p.sent.some(message => message.method === 'ui/open-link'), false);
  }
  const p = page(); p.handshake(); p.result({ credential_file: credentialFile });
  p.deliver({ method: 'ui/notifications/tool-result', params: { isError: true,
    structuredContent: { url, scope: 'project', credential_file: credentialFile } } });
  assert.equal(p.elements.entry.hidden, true);
  assert.equal(p.elements['credential-file'].textContent, '');
});
