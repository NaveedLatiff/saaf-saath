// Fills an empty database with the design's sample data.
//   npm run seed                              only if the database is empty
//   npm run seed -- --reset                   delete everything, then fill
//   npm run seed -- --reset --sunday=2027-02-07   the first event falls on this Sunday
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { POINTS, TREE_DAYS } from './config.js';
import { openDb } from './db.js';
import * as S from './sample.js';
import { taskOf } from './gate.js';
import { SAMPLE } from './passwords.js';

const DAY = 864e5, HOUR = 36e5;
const FIRST_SUNDAY = '2026-12-27';
const TABLES = ['reports', 'asks', 'messages', 'points', 'tree_checks', 'trees', 'weights', 'photos', 'bag_taps', 'teams', 'joins', 'events', 'sessions', 'levels', 'members', 'users', 'orgs'];
const karachi = (day, time = '08:00') => Date.parse(`${day}T${time}:00+05:00`);

function shiftTo(sunday) {
  if (!sunday) return 0;
  const at = karachi(sunday);
  if (!/^\d{4}-\d\d-\d\d$/.test(sunday) || Number.isNaN(at) || new Date(at).getUTCDay() !== 0) throw new Error('--sunday must be a Sunday, like 2027-02-07.');
  return at - karachi(FIRST_SUNDAY);
}

// The parts of the sample data that came later: the foundation's page, the report, why trees died, and emails to sign in with.
// Safe to run again. It never changes words somebody wrote.
function topUp(db) {
  const org = db.get('SELECT id FROM orgs WHERE slug = ?', S.ORG.slug);
  if (!org) return;
  db.run("UPDATE orgs SET headline = ?, places = ? WHERE id = ? AND headline = '' AND places = '[]'", S.ORG.headline, JSON.stringify(S.PLACES), org.id);
  db.run('INSERT OR IGNORE INTO reports (org_id, year, wrong, after) VALUES (?, ?, ?, ?)', org.id, S.REPORT.year, S.REPORT.wrong, S.REPORT.after);
  for (const [name] of [...S.TEAM, ...S.PEOPLE]) db.run("UPDATE users SET email = ?, password = ? WHERE name = ? AND email IS NULL AND phone LIKE '+923005550%'", `${name.toLowerCase().replace(' ', '.')}@example.com`, SAMPLE, name);
  for (const i of S.DEAD_TREES) db.run("UPDATE trees SET note = 'The soil was too shallow there.' WHERE org_id = ? AND tag = ? AND dead = 1 AND note = ''", org.id, String(S.FIRST_TREE + i).padStart(4, '0'));
}

export function seed(db, { reset = false, sunday } = {}) {
  const shift = shiftTo(sunday);
  const at = (day, time) => karachi(day, time) + shift;
  return db.tx(() => {
    if (db.get('SELECT COUNT(*) AS n FROM orgs').n) {
      if (!reset) { topUp(db); return false; }
      for (const t of TABLES) db.run(`DELETE FROM ${t}`);
    }
    const start = at('2026-02-01');
    const org = Number(db.run('INSERT INTO orgs (slug, name, app_name, colour) VALUES (?, ?, ?, ?)', S.ORG.slug, S.ORG.name, S.ORG.app, S.ORG.colour).lastInsertRowid);

    const ids = new Map();
    let line = 101;
    // Only named people get a number and an email.
    const addUser = (name, withPhone) => {
      const phone = !withPhone ? null : name === 'Ayesha Siddiqui' ? '+923005550143' : `+923005550${line++}`;
      const id = Number(db.run('INSERT INTO users (phone, name, verified, created_at) VALUES (?, ?, ?, ?)', phone, name, withPhone ? 1 : 0, start).lastInsertRowid);
      ids.set(name, id);
      return id;
    };
    for (const [name, role, title] of S.TEAM) db.run('INSERT INTO members (org_id, user_id, role, title) VALUES (?, ?, ?, ?)', org, addUser(name, true), role, title);
    for (const [name, level] of S.PEOPLE) {
      const id = addUser(name, true);
      if (level) db.run('INSERT INTO levels (org_id, user_id, level) VALUES (?, ?, ?)', org, id, level);
    }
    for (const name of new Set(S.NEXT.map(e => e.by))) db.run("INSERT INTO members (org_id, user_id, role) VALUES (?, ?, 'organiser')", org, ids.get(name));
    // 14 first names and 15 last names never repeat a pair within 210 steps.
    const others = Array.from({ length: S.PEOPLE_TOTAL - S.PEOPLE.length }, (_, i) => addUser(`${S.FIRST[i % S.FIRST.length]} ${S.LAST[i % S.LAST.length]}`, false));
    const byFirst = new Map([...ids].reverse().map(([name, id]) => [name.split(' ')[0], id]));
    byFirst.set('Sana', ids.get('Sana Yousuf'));

    const addEvent = e => Number(db.run(
      `INSERT INTO events (org_id, kind, name, place, need, map_x, map_y, starts_at, ends_at, capacity, hauler_kind, hauler_name, hauler_phone, hauler_here,
        status, permission, permission_ok, safety, image, image_pos, organiser_id, kg, created_at, hauler_at, spot, bring, supplies) VALUES (${Array(27).fill('?').join(', ')})`,
      org, e.kind, e.name, e.place, e.need || '', e.x, e.y, e.starts, e.starts + 3 * HOUR, e.capacity, ...e.hauler, e.status === 'closed' ? 1 : 0,
      e.status, e.permission || '', e.ok ? 1 : 0, e.safety || '', e.image, e.pos, ids.get(e.by), e.kg ?? null, e.starts - 21 * DAY, e.at ? at(e.day, e.at) : null, e.spot || '', e.bring || '', e.supplies || '').lastInsertRowid);
    const earn = (user, ref, reason, amount, when) => db.run('INSERT INTO points (user_id, ref, reason, amount, at) VALUES (?, ?, ?, ?, ?)', user, ref, reason, amount, when);

    // Mornings that already happened
    const past = S.PAST.map(([day, kind, name, place, people, kg, by, x, y]) => {
      const starts = at(day);
      const capacity = Math.ceil(people / 10) * 10;
      const image = { Clean: 'w1', Plant: 'w2', Sort: 'g1' }[kind];
      const id = addEvent({ kind, name, place, x, y, starts, capacity, hauler: ['Town truck', 'Rashid', '1128'], status: 'closed', ok: 1, image, pos: '50% 70%', by, kg });
      return { id, day, by, people, starts, came: new Map() };
    });
    for (const [name, , count, hours, last] of S.PEOPLE) {
      const could = past.filter(e => e.day <= last).reverse();
      const must = could.filter(e => e.by === name || e.day === last);
      const went = [...must, ...could.filter(e => !must.includes(e))].slice(0, count);
      for (const e of went) e.came.set(ids.get(name), (hours / count) * HOUR);
    }
    let turn = 0;
    for (const e of past) {
      while (e.came.size < e.people) e.came.set(others[turn++ % others.length], 3 * HOUR);
      for (const [user, stayed] of e.came) {
        db.run("INSERT INTO joins (event_id, user_id, status, joined_at, confirmed, came_at, left_at) VALUES (?, ?, 'coming', ?, 1, ?, ?)", e.id, user, e.starts - 5 * DAY, e.starts, Math.round(e.starts + stayed));
        earn(user, `event:${e.id}`, 'arrived', POINTS.arrived, e.starts);
        earn(user, `event:${e.id}`, 'stayed', POINTS.stayed, Math.round(e.starts + stayed));
      }
    }

    // Mornings that are coming
    for (const e of S.NEXT) {
      const starts = at(e.day, e.time);
      const id = addEvent({ ...e, starts });
      if (e === S.NEXT[0]) S.LEADERS.forEach((leader, i) => db.run('INSERT INTO teams (event_id, no, leader, task) VALUES (?, ?, ?, ?)', id, i + 1, leader, taskOf(e.kind, i + 1)));
      for (let i = 0; i < e.coming; i++) db.run("INSERT INTO joins (event_id, user_id, status, joined_at) VALUES (?, ?, 'coming', ?)", id, others[turn++ % others.length], at('2026-12-20') + i * 60e3);
    }

    // Trees. The day they are counted is the day the design was drawn: 24 December.
    const today = at('2026-12-24', '12:00');
    for (let i = 0; i < S.TREE_COUNT; i++) {
      const day = S.PLANTINGS.findLast(p => p[0] <= i)[1];
      const planted = at(day), user = byFirst.get(S.TREE_PEOPLE[(i + 2) % 10]), dead = S.DEAD_TREES.includes(i), no = String(S.FIRST_TREE + i).padStart(4, '0');
      const id = Number(db.run('INSERT INTO trees (org_id, event_id, tag, home, place, user_id, planted_at, dead, watered_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        org, past.find(e => e.day === day).id, no, S.TREE_HOMES[(i + 2) % 6], no === '0412' ? 'School wall, Nazimabad No. 3' : S.TREE_PLACES[i % 4], user, planted, dead ? 1 : 0,
        no === '0412' ? at('2026-12-23') : null).lastInsertRowid);
      for (const d of TREE_DAYS) {
        const due = planted + d * DAY;
        if (due > today || (dead && d > 90) || (S.isLateTree(i) && d === 90)) continue;
        const state = dead && d === 90 ? 'dead' : 'alive';
        db.run('INSERT INTO tree_checks (tree_id, day, state, at) VALUES (?, ?, ?, ?)', id, d, state, due);
        if (state === 'alive') earn(user, `tree:${id}`, `tree${d}`, POINTS[`tree${d}`], due);
      }
    }
    topUp(db);
    return true;
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { values } = parseArgs({ options: { reset: { type: 'boolean' }, sunday: { type: 'string' } } });
  const db = openDb();
  try {
    console.log(seed(db, values) ? 'Sample data is in. Now run: npm run dev' : 'The database already has data, so nothing changed. To delete it all and start again: npm run seed -- --reset');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally { db.close(); }
}
