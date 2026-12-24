import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'saaf-work-'));
process.env.DATA_DIR = dir;
import assert from 'node:assert/strict';
import { test } from 'node:test';
const { createApp } = await import('../src/app.js');
const { openDb } = await import('../src/db.js');
const { seed } = await import('../src/seed.js');
const { makePass } = await import('../src/tokens.js');

test('the full Sunday: gate, before, bags, after, points', async t => {
  const now = Date.parse('2026-12-24T12:00:00+05:00'), db = openDb(':memory:'); seed(db);
  const server = createApp(db, { webDist: '/nowhere', now: () => now }).listen(0);
  t.after(() => { server.closeAllConnections(); server.close(); db.close(); rmSync(dir, { recursive: true }); });
  await new Promise(r => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}/api`, wall = db.get("SELECT id FROM events WHERE name = 'Clear the school wall'").id;
  let cookie = '';
  const call = async (method, path, body, type = 'application/json') => {
    const r = await fetch(base + path, { method, headers: { cookie, ...(body && { 'Content-Type': type }) }, body: body && (type === 'application/json' ? JSON.stringify(body) : body) });
    cookie = r.headers.get('set-cookie')?.split(';')[0] || cookie;
    return { status: r.status, type: r.headers.get('content-type'), ...(r.headers.get('content-type')?.includes('json') ? await r.json() : { bytes: await r.arrayBuffer() }) };
  };
  const at = `/events/${wall}`, jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal((await call('GET', `${at}/day`)).status, 401);
  await call('POST', `${at}/checkin`, { pass: makePass(wall, now), name: 'Kamran' });
  assert.equal((await call('POST', `${at}/photos?kind=after`, jpeg, 'image/jpeg')).status, 409);
  assert.equal((await call('POST', `${at}/photos?kind=before`, Buffer.from('<script>not a photo</script>'), 'image/jpeg')).status, 400);
  assert.equal((await call('POST', `${at}/finish`)).status, 409);
  const { before } = await call('POST', `${at}/photos?kind=before`, jpeg, 'image/jpeg');
  assert.match(before, /^[0-9a-f]{32}\.jpg$/);
  for (const id of ['a'.repeat(32), 'a'.repeat(32), 'b'.repeat(32)]) await call('POST', `${at}/bags`, { id });
  assert.equal((await call('GET', `${at}/day`)).bags, 2); // the same tap twice counts once
  assert.equal((await call('POST', `${at}/bags`, { id: 'x' })).status, 400);
  await call('POST', `${at}/photos?kind=after`, jpeg, 'image/jpeg');
  assert.deepEqual([(await call('POST', `${at}/finish`)).points, (await call('POST', `${at}/finish`)).points], [100, 100]);
  assert.equal((await call('POST', `${at}/bags`, { id: 'c'.repeat(32) })).status, 409);
  const photo = await call('GET', `${at}/photos/${before}`);
  assert.deepEqual([photo.status, photo.type], [200, 'image/jpeg']);
  assert.equal((await call('GET', `${at}/photos/..%2Fsaaf.db`)).status, 404);
  const my = await call('GET', '/my');
  assert.deepEqual([my.points, my.came, my.guest, my.events[0].done], [100, 1, true, 1]);
  assert.ok(!JSON.stringify(await call('GET', '/league')).includes('+92'));
  cookie = '';
  assert.equal((await call('GET', `${at}/photos/${before}`)).status, 401);
});
