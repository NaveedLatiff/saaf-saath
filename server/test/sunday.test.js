process.env.DEMO = 'on';
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
const { createApp } = await import('../src/app.js');
const { openDb } = await import('../src/db.js');
const { seed } = await import('../src/seed.js');
const { gateToken, gateOk, makePass, readPass } = await import('../src/tokens.js');

const START = Date.parse('2026-12-24T12:00:00+05:00'), MIN = 60e3;
const SANA = 'sana.mirza@example.com', AYESHA = 'ayesha.siddiqui@example.com', SAMPLE = 'saafsaath', PASS = 'long enough';
let db, server, base, clock = START;
const stop = () => { server?.closeAllConnections(); server?.close(); db?.close(); server = null; };
beforeEach(async () => {
  stop();
  clock += 2 * 3600e3; // a new hour, so one test never uses up the tries of another
  db = openDb(':memory:'); seed(db);
  server = createApp(db, { webDist: '/nowhere', now: () => clock }).listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(stop);

// A browser with its own cookie
function browser() {
  let cookie = '';
  const call = async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { ...(body && { 'Content-Type': 'application/json' }), cookie }, body: body && JSON.stringify(body) });
    const set = r.headers.get('set-cookie');
    if (set) { cookie = set.split(';')[0]; call.lastCookie = set; }
    return { status: r.status, ...(await r.json()) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b), call, cookie: () => cookie };
}
async function signIn(email, password = SAMPLE) {
  const b = browser();
  assert.equal((await b.post('/auth/login', { email, password })).status, 200);
  return b;
}
// A new person with an account, signed in
async function person(name, i) {
  const email = `person${i}@test.pk`;
  assert.equal((await browser().post('/auth/signup', { name, email, password: PASS })).status, 200);
  return signIn(email, PASS);
}
const id = name => db.get('SELECT id FROM events WHERE name = ?', name).id;
const number = i => `0311${String(i).padStart(7, '0')}`;
const WALL = 'Clear the school wall', DRAIN = 'Drain behind the park', BEACH = 'Beach after the weekend';

test('a join lowers the places left, and the 61st person waits', async () => {
  const wall = id(WALL);
  const first = await (await person('Test One', 1)).post(`/events/${wall}/join`, { phone: number(1) });
  assert.deepEqual(first.mine, { status: 'coming', number: 43, team: null });
  assert.equal(first.event.left, 17);
  for (let i = 2; i <= 18; i++) await (await person(`Test ${i}a`, i)).post(`/events/${wall}/join`, { phone: number(i) });
  const last = await (await person('Late Person', 61)).post(`/events/${wall}/join`, { phone: number(61) });
  assert.deepEqual(last.mine, { status: 'waiting', number: 1, team: null });
  assert.equal(last.event.left, 0);
  assert.equal(last.event.coming, 60);
});

test('joining twice counts once', async () => {
  const b = await person('Test One', 1), wall = id(WALL);
  await b.post(`/events/${wall}/join`, { phone: number(1) });
  const again = await b.post(`/events/${wall}/join`);
  assert.equal(again.mine.number, 43);
  assert.equal(again.event.coming, 43);
  assert.equal((await b.get(`/events/${wall}`)).mine.number, 43);
});

test('a no on Saturday gives the place to the first person waiting', async () => {
  const wall = id(WALL), a = await person('Goes Away', 1), w1 = await person('Waits First', 50), w2 = await person('Waits Second', 51);
  await a.post(`/events/${wall}/join`, { phone: number(1) });
  for (let i = 2; i <= 18; i++) await (await person('Fill', i)).post(`/events/${wall}/join`, { phone: number(i) });
  await w1.post(`/events/${wall}/join`, { phone: number(50) });
  await w2.post(`/events/${wall}/join`, { phone: number(51) });
  assert.equal((await a.post(`/events/${wall}/answer`, { coming: false })).mine, null);
  assert.equal((await w1.get(`/events/${wall}`)).mine.status, 'coming');
  assert.deepEqual((await w2.get(`/events/${wall}`)).mine, { status: 'waiting', number: 1, team: null });
});

test('a join needs an account and a number, and a number belongs to one account', async () => {
  const wall = id(WALL), joins = () => db.get('SELECT COUNT(*) AS n FROM joins').n, before = joins();
  assert.equal((await browser().post(`/events/${wall}/join`, { name: 'Ali', phone: number(1) })).status, 401);
  const ali = await person('Ali', 1), sara = await person('Sara', 2);
  assert.equal((await ali.get('/me')).user.hasPhone, false);
  for (const phone of [undefined, '', '0300 555']) assert.equal((await ali.post(`/events/${wall}/join`, { phone })).status, 400);
  assert.equal((await ali.post(`/events/${id(DRAIN)}/join`, { phone: number(1) })).status, 404);
  assert.equal(joins(), before);
  assert.equal((await ali.post(`/events/${wall}/join`, { phone: number(1) })).status, 200);
  assert.equal((await ali.get('/me')).user.hasPhone, true);
  assert.equal((await sara.post(`/events/${wall}/join`, { phone: number(1) })).status, 409);
  assert.equal((await sara.get(`/events/${wall}`)).mine, null);
});

test('an event that is over takes no more people', async () => {
  const wall = id(WALL), keep = clock;
  clock = Date.parse('2026-12-27T12:00:00+05:00');
  assert.equal((await (await person('Ali', 90)).post(`/events/${wall}/join`, { phone: number(1) })).status, 410);
  assert.ok(!(await browser().get('/events')).events.some(e => e.id === wall));
  clock = keep;
});

test('sign up, then sign in with the same email and password', async () => {
  const b = browser(), form = { name: ' Ali  Raza ', email: ' Ali@Test.PK ', password: PASS };
  const made = await b.post('/auth/signup', form);
  assert.deepEqual([made.status, made.ok], [200, true]);
  assert.equal(b.cookie(), ''); // signing in is the next step
  const row = db.get("SELECT * FROM users WHERE email = 'ali@test.pk'");
  assert.equal(row.name, 'Ali Raza');
  assert.ok(!row.password.includes(PASS));
  const me = await b.post('/auth/login', { email: 'ALI@test.pk', password: PASS });
  assert.deepEqual([me.status, me.user.first, me.user.guest], [200, 'Ali', false]);
  assert.ok(!JSON.stringify(me).includes(row.password));
  assert.match(b.call.lastCookie, /HttpOnly/i);
  assert.equal((await b.get('/me')).user.name, 'Ali Raza');
  assert.equal((await browser().post('/auth/signup', { ...form, password: 'another one' })).status, 409);
  assert.equal((await browser().post('/auth/login', { email: 'ali@test.pk', password: 'another one' })).status, 401);
});

test('a bad sign up saves nothing, and two at once make one account', async () => {
  const users = () => db.get('SELECT COUNT(*) AS n FROM users').n, before = users(), good = { name: 'Ali', email: 'ali@test.pk', password: PASS };
  for (const bad of [{ name: '' }, { name: '123' }, { email: '' }, { email: 'ali' }, { email: 'a b@test.pk' }, { password: 'short' }, { password: undefined }, { password: 'x'.repeat(201) }, { password: { a: 1 } }]) assert.equal((await browser().post('/auth/signup', { ...good, ...bad })).status, 400);
  assert.equal(users(), before);
  const both = await Promise.all([1, 2].map(() => browser().post('/auth/signup', good)));
  assert.deepEqual(both.map(r => r.status).sort(), [200, 409]);
  assert.equal(users(), before + 1);
});

test('a wrong password and an unknown email look the same, and ten tries is the end', async () => {
  await person('Ali', 1);
  const b = browser(), wrong = await b.post('/auth/login', { email: 'person1@test.pk', password: 'not this one' });
  const unknown = await b.post('/auth/login', { email: 'nobody@test.pk', password: 'not this one' });
  assert.deepEqual([wrong.status, wrong.error], [unknown.status, unknown.error]);
  assert.equal(b.cookie(), '');
  for (let i = 0; i < 10; i++) await b.post('/auth/login', { email: 'person1@test.pk', password: 'not this one' });
  assert.equal((await b.post('/auth/login', { email: 'person1@test.pk', password: PASS })).status, 429);
  clock += 16 * MIN;
  assert.equal((await b.post('/auth/login', { email: 'person1@test.pk', password: PASS })).status, 200);
});

test('somebody who came with a name only signs up and keeps the points', async () => {
  const wall = id(WALL), b = browser();
  await b.post(`/events/${wall}/checkin`, { pass: makePass(wall, clock), name: 'Kamran' });
  assert.equal((await b.get('/me')).user.guest, true);
  assert.equal((await b.post('/auth/login', { email: '', password: '' })).status, 401);
  assert.equal((await b.post('/auth/signup', { name: 'Kamran Yousaf', email: 'kamran@test.pk', password: PASS })).status, 200);
  const again = await signIn('kamran@test.pk', PASS);
  assert.equal((await again.get(`/events/${wall}`)).mine.team, 1);
  assert.equal(db.get("SELECT COUNT(*) AS n FROM users WHERE name LIKE 'Kamran%'").n, 1);
});

test('signing out ends the session on the server', async () => {
  const b = await signIn(SANA), cookie = b.cookie();
  assert.equal((await b.get('/me')).user.first, 'Sana');
  await b.post('/auth/out');
  const r = await fetch(`${base}/me`, { headers: { cookie } });
  assert.equal((await r.json()).user, null);
});

test('the dashboard opens for an admin only', async () => {
  assert.equal((await browser().get('/desk/today')).status, 401);
  assert.equal((await (await signIn(AYESHA)).get('/desk/today')).status, 403);
  const viewer = 'maryam.aziz@example.com';
  assert.equal((await (await signIn(viewer)).get('/desk/events')).status, 403);
  const today = await (await signIn(SANA)).get('/desk/today');
  assert.equal(today.org, 'Roshan Karachi Trust');
  assert.equal(today.year.kg, 4380);
  assert.deepEqual(today.jobs.map(j => j.title), ['Drain behind the park wants a yes', 'Nobody takes the waste on 24 January', '15 trees have no photo yet']);
});

test('an approved event appears on the public map', async () => {
  const sana = await signIn(SANA), drain = id(DRAIN);
  assert.ok(!(await browser().get('/events')).events.some(e => e.id === drain));
  assert.equal((await sana.post(`/desk/events/${drain}/approve`)).event.state, 'open');
  assert.ok((await browser().get('/events')).events.some(e => e.id === drain));
});

test('no named person for the waste, no approval', async () => {
  const sana = await signIn(SANA), beach = id(BEACH);
  assert.equal((await sana.post(`/desk/events/${beach}/approve`)).status, 409);
  assert.equal((await sana.post(`/desk/events/${beach}/changes`)).event.state, 'changes');
  assert.match(db.get("SELECT text FROM messages WHERE ref = ?", `event:${beach}`).text, /Nobody is named/);
});

test('one foundation cannot touch the events of another', async () => {
  const other = Number(db.run("INSERT INTO orgs (slug, name, app_name) VALUES ('other', 'Other Trust', 'Other')").lastInsertRowid);
  const boss = Number(db.run("INSERT INTO users (email, password, name, created_at) VALUES ('boss@example.com', 'sample', 'Other Boss', 0)").lastInsertRowid);
  db.run("INSERT INTO members (org_id, user_id, role) VALUES (?, ?, 'admin')", other, boss);
  const b = await signIn('boss@example.com'), drain = id(DRAIN);
  assert.deepEqual((await b.get('/desk/events')).events, []);
  assert.equal((await b.get('/desk/today?org=roshan-karachi')).status, 403);
  assert.equal((await b.post(`/desk/events/${drain}/approve`)).status, 404);
  assert.equal((await b.post(`/desk/events/${drain}/changes`)).status, 404);
  assert.equal((await b.get(`/events/${id(WALL)}/gate`)).status, 403);
  assert.equal(db.get('SELECT status FROM events WHERE id = ?', drain).status, 'waiting');
});

test('tree reminders are written once a week', async () => {
  const sana = await signIn(SANA);
  assert.equal((await sana.post('/desk/trees/remind')).sent, 15);
  assert.equal((await sana.post('/desk/trees/remind')).sent, 0);
  assert.equal((await sana.get('/desk/today')).jobs.length, 2);
});

test('the gate code changes every 15 seconds, and an old one does not work', () => {
  const t = 1_800_000_000_000, { token } = gateToken(5, t);
  assert.notEqual(gateToken(5, t + 15e3).token, token);
  assert.ok(gateOk(5, token, t + 15e3)); // slow phones
  assert.ok(!gateOk(5, token, t + 30e3));
  assert.ok(!gateOk(6, token, t));
  const pass = makePass(5, t);
  assert.equal(readPass(pass, t + 9 * MIN), 5);
  assert.equal(readPass(pass, t + 10 * MIN), null);
  assert.equal(readPass(pass.replace(/^5/, '6'), t), null);
  assert.equal(readPass('', t), null);
});

test('only the organiser and the foundation see the gate code and the live channel', async () => {
  const wall = id(WALL);
  for (const p of ['gate', 'live']) {
    assert.equal((await browser().get(`/events/${wall}/${p}`)).status, 401);
    assert.equal((await (await signIn(AYESHA)).get(`/events/${wall}/${p}`)).status, 403);
  }
  const bilal = await signIn('bilal.ahmed@example.com');
  assert.equal((await bilal.get(`/events/${wall}/gate`)).token.length, 14);
  assert.equal((await bilal.get(`/events/${id('Plant twelve neem')}/gate`)).status, 403);
});

test('scan, type a name, and the name is on the big screen within two seconds', async () => {
  const wall = id(WALL), sana = await signIn(SANA), judge = browser();
  const stream = await fetch(`${base}/events/${wall}/live`, { headers: { cookie: sana.cookie() } });
  const reader = stream.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  const until = async word => { while (!text.includes(word)) text += (await reader.read()).value; };
  await until('event: state');

  const { token } = await sana.get(`/events/${wall}/gate`);
  const { pass } = await judge.post(`/events/${wall}/scan`, { token });
  clock += 5 * MIN; // slow typing is fine
  const sent = Date.now();
  const inside = await judge.post(`/events/${wall}/checkin`, { pass, name: '  Kamran   Yousaf ' });
  await until('event: arrived');
  await until('}\n\n');
  assert.ok(Date.now() - sent < 2000);
  assert.match(text, /"name":"Kamran"/);
  assert.doesNotMatch(text, /Yousaf|\+92/);
  assert.deepEqual([inside.name, inside.team, inside.here, inside.leader], ['Kamran', 1, 1, 'Hira']);
  assert.equal((await judge.post(`/events/${wall}/checkin`, { pass })).here, 1); // twice counts once
  assert.equal(db.get("SELECT SUM(amount) AS n FROM points WHERE ref = ?", `event:${wall}`).n, 50);
  await reader.cancel();
});

test('no pass, no entry', async () => {
  const wall = id(WALL), b = browser();
  assert.equal((await b.post(`/events/${wall}/scan`, { token: 'aaaaaaaaaaaaaa' })).status, 410);
  assert.equal((await b.post(`/events/${wall}/checkin`, { name: 'Sneaky' })).status, 410);
  assert.equal((await b.post(`/events/${wall}/checkin`, { name: 'Sneaky', pass: makePass(id(DRAIN), clock) })).status, 410);
  const pass = makePass(wall, clock);
  clock += 11 * MIN;
  assert.equal((await b.post(`/events/${wall}/checkin`, { name: 'Late', pass })).status, 410);
});

test('each person goes to the smallest team', async () => {
  const wall = id(WALL), sana = await signIn(SANA), teams = [];
  for (let i = 0; i < 8; i++) teams.push((await sana.post(`/events/${wall}/checkin`, { name: `Person ${i}` })).team);
  assert.deepEqual(teams, [1, 2, 3, 4, 5, 6, 1, 2]);
});

test('an older database gets the new columns', () => {
  const old = openDb(':memory:');
  assert.ok(old.get("SELECT 1 AS ok FROM pragma_table_info('events') WHERE name = 'hauler_at'"));
  old.close();
});

test('a new name and colour reach the public pages, and only an admin can change them', async () => {
  const sana = await signIn(SANA), wall = id(WALL);
  const { team } = await sana.get('/desk/brand');
  assert.deepEqual(team.map(t => t.yes), [true, true, false]);
  const [me, imran, maryam] = team.map(t => t.id);
  const change = (who, body) => who.call('PATCH', '/desk/brand', { name: 'Roshan Karachi', colour: '#0B4F8A', yes: [me, imran], ...body });
  assert.equal((await change(sana)).status, 200);
  const { event } = await browser().get(`/events/${wall}`);
  assert.deepEqual([event.org.app, event.org.colour], ['Roshan Karachi', '#0B4F8A']);
  assert.equal((await browser().get('/orgs/roshan-karachi')).org.colour, '#0B4F8A');

  assert.equal((await change(sana, { colour: 'red;}' })).status, 400);
  assert.equal((await change(sana, { name: '  ' })).status, 400);
  assert.equal((await change(sana, { name: 'A name that is far too long' })).status, 400);
  assert.equal((await change(sana, { yes: [me, 99999] })).status, 400);
  assert.equal((await change(sana, { yes: [imran] })).status, 409);
  assert.equal((await change(browser())).status, 401);
  assert.equal((await change(await signIn(AYESHA))).status, 403);

  const reports = await signIn('maryam.aziz@example.com');
  assert.equal((await change(reports)).status, 403);
  assert.equal((await change(sana, { yes: [me, maryam] })).status, 200);
  assert.equal((await reports.get('/desk/today')).status, 200);
  assert.equal((await (await signIn('imran.qureshi@example.com')).get('/desk/today')).status, 403);
});

test("a foundation's page counts from the database and names nobody", async () => {
  const page = await browser().get('/orgs/roshan-karachi');
  assert.deepEqual(page.year, { cleanups: 10, came: 640, kg: 4380, trees: 120, alive: 96 });
  assert.equal(page.events.length, 3);
  // Day 1 is the morning it was planted, 28 October.
  const day = Math.floor((clock - Date.parse('2026-10-28T08:00:00+05:00')) / 864e5) + 1;
  assert.equal(page.places[1].text, `Tree 0412, day ${day}`);
  assert.ok(!JSON.stringify(page).includes('+92'));
  assert.equal((await browser().get('/orgs/nobody')).status, 404);
});

test('a leader needs five events and a yes, and no phone number leaves the server', async () => {
  const sana = await signIn(SANA), { people } = await sana.get('/desk/people');
  assert.equal(people.length, 214);
  assert.ok(!JSON.stringify(people).includes('+92'));
  assert.deepEqual(people.filter(p => p.canLead).map(p => p.name).sort(), ['Danish Rafiq', 'Faraz Ali', 'Noor Fatima', 'Owais Memon', 'Sana Yousuf']);
  const named = name => people.find(p => p.name === name);
  assert.deepEqual([named('Bilal Ahmed').events, named('Bilal Ahmed').hours, named('Bilal Ahmed').level], [10, 41, 'Organiser']);
  const faraz = named('Faraz Ali').id;
  assert.equal((await sana.post(`/desk/people/${faraz}/leader`)).person.level, 'Leader');
  assert.equal((await sana.post(`/desk/people/${faraz}/leader`)).status, 200);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM messages WHERE user_id = ?', faraz).n, 1);
  assert.equal((await sana.post(`/desk/people/${named('Hamza Sheikh').id}/leader`)).status, 409);
  assert.equal((await sana.post('/desk/people/99999/leader')).status, 404);
  assert.equal((await (await signIn(AYESHA)).post(`/desk/people/${faraz}/leader`)).status, 403);
});

test('trees: counted, reminded once, and a dead one asks for a new one', async () => {
  const sana = await signIn(SANA), { trees } = await sana.get('/desk/trees');
  const n = s => trees.filter(t => t.state === s);
  assert.deepEqual([n('alive').length, n('late').length, n('died').length], [96, 15, 9]);
  const late = n('late')[0].tag, dead = n('died')[0].tag;
  for (let i = 0; i < 2; i++) assert.equal((await sana.post(`/desk/trees/${late}/remind`)).status, 200);
  assert.equal(db.get("SELECT COUNT(*) AS n FROM messages WHERE ref LIKE 'tree:%'").n, 1);
  assert.equal((await sana.post(`/desk/trees/${dead}/remind`)).status, 409);
  assert.equal((await sana.post(`/desk/trees/${dead}/replant`)).text, 'Asked for 3 January');
  assert.equal((await sana.post(`/desk/trees/${late}/replant`)).status, 409);
  assert.equal((await browser().post(`/desk/trees/${late}/remind`)).status, 401);
});

test('anybody can water a tree or say something is wrong, once a day for its people', async () => {
  const b = browser(), { tree } = await b.get('/trees/0412');
  assert.equal(tree.person, 'Ayesha');
  assert.deepEqual(tree.checks.map(c => c.state), ['alive', null, null, null]);
  assert.equal((await b.post('/trees/0412/water')).tree.wateredAt, clock);
  for (let i = 0; i < 2; i++) assert.equal((await b.post('/trees/0412/wrong')).status, 200);
  assert.equal(db.get("SELECT COUNT(*) AS n FROM messages WHERE ref LIKE 'help:%'").n, 3); // Ayesha and two admins
  assert.equal((await b.get('/trees/9999')).status, 404);
});

test('a viewer reads the report and nothing else', async () => {
  const maryam = await signIn('maryam.aziz@example.com'), report = await maryam.get('/desk/report');
  assert.deepEqual([report.kg, report.came, report.rows.length, report.only], [4380, 640, 10, true]);
  for (const path of ['people', 'trees', 'events', 'today', 'brand']) assert.equal((await maryam.get(`/desk/${path}`)).status, 403);
  assert.equal((await (await signIn(AYESHA)).get('/desk/report')).status, 403);
});
