import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';
import { seed } from '../src/seed.js';

const db = openDb(':memory:');
const dist = mkdtempSync(join(tmpdir(), 'saaf-'));
let server, base;
const get = async path => { const r = await fetch(base + path); return { status: r.status, type: r.headers.get('content-type'), body: await r.text() }; };
const json = async path => { const r = await get(path); return { ...r, body: JSON.parse(r.body) }; };

before(async () => {
  seed(db);
  writeFileSync(join(dist, 'index.html'), '<title>web</title>');
  server = createApp(db, { webDist: dist, now: () => Date.parse('2026-12-24T12:00:00+05:00') }).listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://localhost:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); db.close(); rmSync(dist, { recursive: true }); });

test('the sample adds up to the numbers in the design', () => {
  const cleanups = db.get("SELECT COUNT(*) AS n, SUM(kg) AS kg FROM events WHERE status = 'closed' AND kind != 'Plant'");
  assert.deepEqual({ ...cleanups }, { n: 10, kg: 4380 });
  assert.equal(db.get("SELECT COUNT(*) AS n FROM joins j JOIN events e ON e.id = j.event_id WHERE e.status = 'closed' AND e.kind != 'Plant' AND j.came_at IS NOT NULL").n, 640);
  assert.equal(db.get('SELECT COUNT(DISTINCT user_id) AS n FROM joins WHERE came_at IS NOT NULL').n, 214);
});

test('each named person has the events, hours and last day in the design', () => {
  const row = name => ({ ...db.get("SELECT COUNT(*) AS events, ROUND(SUM(left_at - came_at) / 3600000.0) AS hours, date(MAX(came_at) / 1000, 'unixepoch', '+5 hours') AS last FROM joins j JOIN users u ON u.id = j.user_id WHERE u.name = ? AND came_at IS NOT NULL", name) });
  assert.deepEqual(row('Bilal Ahmed'), { events: 10, hours: 41, last: '2026-10-18' });
  assert.deepEqual(row('Rabia Khan'), { events: 9, hours: 38, last: '2026-10-28' });
  assert.deepEqual(row('Hamza Sheikh'), { events: 1, hours: 3, last: '2026-12-13' });
  // five people have five events and no level yet
  const ready = db.all('SELECT user_id FROM joins WHERE came_at IS NOT NULL AND user_id NOT IN (SELECT user_id FROM levels) GROUP BY user_id HAVING COUNT(*) >= 5');
  assert.equal(ready.length, 5);
});

test('120 trees: 96 alive, 15 photos late, 9 died', () => {
  const now = Date.parse('2026-12-24T12:00:00+05:00');
  const late = db.get('SELECT COUNT(*) AS n FROM trees t WHERE dead = 0 AND planted_at + 90 * 86400000 < ? AND NOT EXISTS (SELECT 1 FROM tree_checks c WHERE c.tree_id = t.id AND c.day = 90)', now).n;
  const dead = db.get('SELECT COUNT(*) AS n FROM trees WHERE dead = 1').n;
  assert.deepEqual([db.get('SELECT COUNT(*) AS n FROM trees').n - late - dead, late, dead], [96, 15, 9]);
});

test('the map shows open events only, with places left', async () => {
  const { body } = await json('/api/events');
  assert.deepEqual(body.events.map(e => [e.name, e.left]), [['Clear the school wall', 18], ['Plant twelve neem', 3], ['Sort the market heap', 22], ['Shade for the bus stop', 8]]);
});

test('no phone number leaves in a public answer', async () => {
  const { body } = await get('/api/events');
  assert.doesNotMatch(body, /phone|\+92|1128/i);
});

test('an event waiting for approval cannot be opened by its address', async () => {
  const id = db.get("SELECT id FROM events WHERE name = 'Drain behind the park'").id;
  assert.equal((await json(`/api/events/${id}`)).status, 404);
  assert.equal((await json('/api/events/abc')).status, 404);
  const open = db.get("SELECT id FROM events WHERE name = 'Clear the school wall'").id;
  assert.equal((await json(`/api/events/${open}`)).body.event.organiser, 'Bilal Ahmed');
});

test('an unknown api address is JSON, any other address is the website', async () => {
  assert.equal((await json('/api/nothing')).status, 404);
  const page = await get('/desk/events');
  assert.equal(page.status, 200);
  assert.match(page.body, /<title>web/);
});

test('seeding twice changes nothing, reset starts again, and --sunday moves every date', () => {
  const d = openDb(':memory:');
  assert.equal(seed(d), true);
  d.run("UPDATE orgs SET name = 'Changed'");
  assert.equal(seed(d), false);
  assert.equal(d.get('SELECT name FROM orgs').name, 'Changed');
  assert.throws(() => seed(d, { reset: true, sunday: '2027-02-08' }), /must be a Sunday/);
  assert.equal(seed(d, { reset: true, sunday: '2027-02-07' }), true);
  assert.equal(d.get('SELECT name FROM orgs').name, 'Roshan Karachi Trust');
  assert.equal(d.get("SELECT starts_at FROM events WHERE name = 'Clear the school wall'").starts_at, Date.parse('2027-02-07T08:00:00+05:00'));
  d.close();
});

test('a failed transaction leaves nothing behind', () => {
  const d = openDb(':memory:');
  assert.throws(() => d.tx(() => { d.run("INSERT INTO orgs (slug, name, app_name) VALUES ('a', 'a', 'a')"); throw new Error('stop'); }), /stop/);
  assert.equal(d.get('SELECT COUNT(*) AS n FROM orgs').n, 0);
  d.close();
});
