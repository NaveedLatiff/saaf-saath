import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'saaf-host-'));
process.env.DATA_DIR = dir; process.env.DEMO = 'on';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const { createApp } = await import('../src/app.js');
const { openDb } = await import('../src/db.js');
const { seed } = await import('../src/seed.js');
const { makePass } = await import('../src/tokens.js');

test('an event goes from four questions to closed, with weights, points and a certificate', async t => {
  let now = Date.parse('2026-12-24T12:00:00+05:00');
  const db = openDb(':memory:'); seed(db);
  const server = createApp(db, { webDist: '/nowhere', now: () => now }).listen(0);
  t.after(() => { server.closeAllConnections(); server.close(); db.close(); rmSync(dir, { recursive: true }); });
  await new Promise(r => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const browser = () => { let cookie = ''; return async (method, path, body, type = 'application/json') => {
    const r = await fetch(base + path, { method, headers: { cookie, ...(body && { 'Content-Type': type }) }, body: body && (type === 'application/json' ? JSON.stringify(body) : body) });
    cookie = r.headers.get('set-cookie')?.split(';')[0] || cookie;
    return { status: r.status, ...(await r.json()) };
  }; };
  const login = async (email, password = 'saafsaath') => { const b = browser(); assert.equal((await b('POST', '/auth/login', { email, password })).status, 200); return b; };
  await browser()('POST', '/auth/signup', { name: 'Nadia Khan', email: 'nadia@test.pk', password: 'long enough' });
  const nadia = await login('nadia@test.pk', 'long enough'), sana = await login('sana.mirza@example.com'), ayesha = await login('ayesha.siddiqui@example.com'), guest = browser();
  const form = { kind: 'Clean', name: 'Clean the bus stop', place: 'Korangi 5', spot: 'by the tea shop', mapX: 400, mapY: 400, day: '2027-01-10', time: '08:00', capacity: 20, haulerKind: 'Town truck', haulerName: 'Akram', haulerPhone: '0300 5550999', haulerTime: '11:00', permission: 'Town office letter', safety: 'Glass by the gate' };

  assert.equal((await guest('POST', '/events', form)).status, 401);
  for (const bad of [{ kind: 'Burn' }, { name: ' ' }, { day: '2020-01-01' }, { day: 'soon' }, { capacity: 1000 }, { mapX: null }, { mapX: 'x' }, { haulerName: '' }, { haulerKind: 'Nobody' }, { haulerPhone: '12' }, { permission: '' }, { safety: '' }]) assert.equal((await nadia('POST', '/events', { ...form, ...bad })).status, 400, JSON.stringify(bad));
  const { id } = await nadia('POST', '/events', form);
  assert.equal((await guest('GET', `/events/${id}`)).status, 404); // not on the map yet
  assert.equal((await ayesha('GET', `/run/${id}`)).status, 404);
  assert.equal((await ayesha('PUT', `/run/${id}`, form)).status, 404);
  assert.equal((await nadia('POST', `/run/${id}/close`)).status, 409);
  await sana('POST', `/desk/events/${id}/changes`, { note: 'Start later.' });
  assert.deepEqual([(await nadia('GET', `/run/${id}`)).event.status, (await nadia('GET', '/my')).runs[0].note], ['changes', 'Start later.']);
  assert.equal((await nadia('PUT', `/run/${id}`, { ...form, time: '09:00' })).status, 200);
  assert.equal((await sana('POST', `/desk/events/${id}/approve`)).event.state, 'open');
  assert.equal((await nadia('PUT', `/run/${id}`, form)).status, 409);
  assert.ok(!JSON.stringify(await guest('GET', `/events/${id}`)).includes('5550999'));

  await ayesha('POST', `/events/${id}/join`);
  const list = (await nadia('GET', `/run/${id}`)).people;
  assert.deepEqual([list[0].name, list[0].phone], ['Ayesha Siddiqui', '+923005550143']);

  now = Date.parse('2027-01-10T09:00:00+05:00');
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), a = `/events/${id}`;
  await ayesha('POST', `${a}/checkin`, { pass: makePass(id, now) });
  assert.equal((await nadia('POST', `/run/${id}/close`)).status, 409);
  await ayesha('POST', `${a}/photos?kind=before`, jpeg, 'image/jpeg');
  await ayesha('POST', `${a}/bags`, { id: 'a'.repeat(32) });
  await ayesha('POST', `${a}/photos?kind=after`, jpeg, 'image/jpeg');
  assert.equal((await nadia('POST', `/run/${id}/truck`, { here: true })).event.hauler.here, true);
  assert.equal((await nadia('POST', `/run/${id}/photo`, Buffer.from('not a photo at all'), 'image/jpeg')).status, 400);
  assert.ok((await nadia('POST', `/run/${id}/photo`, jpeg, 'image/jpeg')).truckPhoto);
  assert.equal((await nadia('PUT', `/run/${id}/weights`, { weights: [{ material: 'Gold', kg: 1 }] })).status, 400);
  assert.equal((await nadia('PUT', `/run/${id}/weights`, { weights: [{ material: 'Plastic', kg: -4 }] })).status, 400);
  await nadia('PUT', `/run/${id}/weights`, { weights: [{ material: 'Plastic', kg: 10, rate: 45 }, { material: 'Landfill', kg: 90 }] });
  assert.equal((await ayesha('POST', `/run/${id}/close`)).status, 404);
  now += 2 * 36e5;
  const closed = await nadia('POST', `/run/${id}/close`);
  assert.deepEqual([closed.event.status, closed.event.kg, closed.people[0].phone], ['closed', 100, null]);
  assert.equal(db.get('SELECT SUM(amount) AS n FROM points WHERE ref = ?', `event:${id}`).n, 100);
  assert.equal((await nadia('POST', `/run/${id}/close`)).status, 409);

  const { events, kg } = await guest('GET', '/results');
  assert.deepEqual([events[0].name, events[0].kg, kg], ['Clean the bus stop', 100, 4480]);
  const { cert } = await ayesha('GET', '/my'), paper = await guest('GET', `/certificates/${cert}`);
  assert.deepEqual([paper.name, paper.mornings, paper.hours], ['Ayesha Siddiqui', 4, 11]);
  assert.equal((await ayesha('GET', '/my')).cert, cert);
  assert.equal((await nadia('GET', '/my')).cert, null);
  assert.equal((await guest('GET', `/certificates/${'0'.repeat(24)}`)).status, 404);
});
