// The organiser: starts an event, runs the day, weighs, closes. And the pages about what is done.
import { randomBytes } from 'node:crypto';
import { POINTS } from './config.js';
import { yearOf } from './desk.js';
import { fail } from './fail.js';
import { limit } from './limit.js';
import { cleanPhone, isSample } from './people.js';

const HOUR = 36e5, DAY = 864e5;
const HAULERS = ['Town truck', 'Private pickup', 'Kabari only'], MATERIALS = ['Plastic', 'Paper, card', 'Metal'];
const LOOK = { Clean: ['w0', '40% 80%'], Plant: ['s2', '50% 38%'], Sort: ['g1', '40% 76%'] };
const words = (input, max, missing) => {
  const text = String(input ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();
  if (!text && missing) throw fail(400, missing);
  return [...text].slice(0, max).join('');
};
const at = (day, time, message) => {
  const t = /^\d{4}-\d\d-\d\d$/.test(day) && /^\d\d:\d\d$/.test(time) ? Date.parse(`${day}T${time}:00+05:00`) : NaN;
  if (Number.isNaN(t)) throw fail(400, message);
  return t;
};

function read(b, now) {
  const kind = LOOK[b.kind] ? b.kind : null;
  if (!kind) throw fail(400, 'Choose clean, plant or sort.');
  const starts = at(b.day, b.time, 'Choose the day and the time.');
  if (starts < now + HOUR || starts > now + 365 * DAY) throw fail(400, 'Choose a time that is still to come, within a year.');
  const capacity = Number(b.capacity), [x, y] = [Number(b.mapX), Number(b.mapY)];
  if (!Number.isInteger(capacity) || capacity < 5 || capacity > 200) throw fail(400, 'Between 5 and 200 people.');
  if (b.mapX == null || b.mapY == null || !(x >= 0 && x <= 1000 && y >= 0 && y <= 1000)) throw fail(400, 'Press the place on the map.');
  if (kind !== 'Plant' && !HAULERS.includes(b.haulerKind)) throw fail(400, 'Choose who takes the waste away.');
  const [image, pos] = LOOK[kind];
  return {
    kind, name: words(b.name, 60, 'Give it a name, like Clear the school wall.'), place: words(b.place, 60, 'Write the area.'), spot: words(b.spot, 80),
    map_x: x, map_y: y, starts_at: starts, ends_at: starts + 3 * HOUR, capacity,
    hauler_kind: kind === 'Plant' ? 'Waterer' : b.haulerKind, hauler_name: words(b.haulerName, 60, kind === 'Plant' ? 'Write who waters the trees.' : 'Write the name of the person who takes the waste.'),
    hauler_phone: cleanPhone(b.haulerPhone), hauler_at: b.haulerTime ? at(b.day, b.haulerTime, 'Choose the time.') : null,
    permission: words(b.permission, 120, 'Write who said yes to this place.'), permission_ok: 1, safety: words(b.safety, 160, 'Write what can hurt somebody there.'),
    bring: words(b.bring, 160), supplies: words(b.supplies, 160), image, image_pos: pos,
  };
}

export function start(db, user, body, now) {
  if (!user.email) throw fail(403, 'Make an account first.');
  const e = read(body, now), org = body.org ? db.get('SELECT id FROM orgs WHERE slug = ?', String(body.org)) : db.get('SELECT id FROM orgs ORDER BY id LIMIT 1');
  if (!org) throw fail(400, 'Choose a foundation.');
  if (!limit(`start:${user.id}`, 10, DAY, now)) throw fail(429, 'That is a lot of events for one day.');
  const row = { org_id: org.id, organiser_id: user.id, created_at: now, status: 'waiting', ...e }, keys = Object.keys(row);
  return { id: Number(db.run(`INSERT INTO events (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, ...Object.values(row)).lastInsertRowid) };
}

// The person who runs it, or an admin of its foundation
export function owned(db, id, user) {
  const e = /^\d{1,9}$/.test(id) && db.get('SELECT * FROM events WHERE id = ?', Number(id));
  if (!e || !(e.organiser_id === user.id || db.get("SELECT 1 AS ok FROM members WHERE org_id = ? AND user_id = ? AND role = 'admin'", e.org_id, user.id))) throw fail(404, 'This event is not yours.');
  return e;
}
export function change(db, e, body, now) {
  if (!['waiting', 'changes'].includes(e.status)) throw fail(409, 'People have joined already, so it cannot change here.');
  const next = read(body, now), keys = Object.keys(next);
  db.run(`UPDATE events SET ${keys.map(k => `${k} = ?`).join(', ')}, status = 'waiting', note = '' WHERE id = ?`, ...Object.values(next), e.id);
  return { id: e.id };
}

const photoOf = (db, e, kind) => db.get('SELECT id FROM photos WHERE event_id = ? AND kind = ? ORDER BY at DESC, rowid DESC LIMIT 1', e.id, kind)?.id || null;
const loads = (db, e) => db.all('SELECT material, kg, rate FROM weights WHERE event_id = ?', e.id);
function todo(db, e, came, bags) {
  const list = [{ text: 'Somebody checked in', ok: came > 0 }];
  if (e.kind !== 'Plant') {
    list.push({ text: 'Before and after photos', ok: !!photoOf(db, e, 'before') && !!photoOf(db, e, 'after') }, { text: `${bags} ${bags === 1 ? 'bag' : 'bags'} counted`, ok: bags > 0 },
      { text: 'Photo of the loaded truck', ok: !!photoOf(db, e, 'truck') }, { text: 'Weights', ok: loads(db, e).some(w => w.kg > 0) });
  }
  return list;
}
export function run(db, e) {
  const over = e.status === 'closed';
  const people = db.all("SELECT u.name, u.phone, j.status, j.team, j.came_at IS NOT NULL AS here FROM joins j JOIN users u ON u.id = j.user_id WHERE j.event_id = ? AND j.status != 'not_coming' ORDER BY here DESC, j.status, j.joined_at, j.rowid", e.id);
  const came = people.filter(p => p.here).length, bags = db.get('SELECT COUNT(*) AS n FROM bag_taps WHERE event_id = ?', e.id).n;
  const teams = db.all('SELECT t.no, t.leader, t.task, (SELECT COUNT(*) FROM joins j WHERE j.event_id = t.event_id AND j.team = t.no AND j.came_at IS NOT NULL) AS people, (SELECT COUNT(*) FROM bag_taps b WHERE b.event_id = t.event_id AND b.team = t.no) AS bags FROM teams t WHERE t.event_id = ? ORDER BY t.no', e.id);
  return {
    event: {
      id: e.id, kind: e.kind, name: e.name, place: e.place, spot: e.spot, startsAt: e.starts_at, capacity: e.capacity, status: e.status, note: e.note, image: e.image, imagePos: e.image_pos, mapX: e.map_x, mapY: e.map_y, kg: e.kg,
      hauler: { kind: e.hauler_kind, name: e.hauler_name, phone: e.hauler_phone, at: e.hauler_at, here: !!e.hauler_here }, permission: e.permission, safety: e.safety, bring: e.bring, supplies: e.supplies,
    },
    // When it is closed nobody needs to call anybody.
    people: people.map(p => ({ name: p.name, phone: over ? null : p.phone, status: p.status, team: p.team, here: !!p.here })),
    came, bags, teams, weights: loads(db, e), truckPhoto: photoOf(db, e, 'truck'), todo: todo(db, e, came, bags),
  };
}
const mustBeOpen = e => { if (e.status !== 'open') throw fail(409, e.status === 'closed' ? 'This event is closed.' : 'The foundation has not said yes yet.'); };
export function truck(db, e, here) { mustBeOpen(e); db.run('UPDATE events SET hauler_here = ? WHERE id = ?', here ? 1 : 0, e.id); }
export const weigh = (db, e, list) => db.tx(() => {
  mustBeOpen(e);
  if (!Array.isArray(list)) throw fail(400, 'We could not read that.');
  const rows = list.map(w => ({ material: w?.material, kg: Number(w?.kg), rate: Number(w?.rate || 0) }));
  if (!rows.every(w => [...MATERIALS, 'Landfill'].includes(w.material) && w.kg >= 0 && w.kg <= 20000 && w.rate >= 0 && w.rate <= 10000)) throw fail(400, 'Write the kilos as a number.');
  db.run('DELETE FROM weights WHERE event_id = ?', e.id);
  for (const w of rows) if (w.kg) db.run('INSERT OR REPLACE INTO weights (event_id, material, kg, rate) VALUES (?, ?, ?, ?)', e.id, w.material, w.kg, w.rate);
});
// Everybody who came gets the points for staying.
export const close = (db, e, now) => db.tx(() => {
  mustBeOpen(e);
  const { todo: list } = run(db, e), missing = list.filter(t => !t.ok);
  if (missing.length) throw fail(409, `Still missing: ${missing.map(t => t.text.toLowerCase()).join(', ')}.`);
  for (const { user_id } of db.all('SELECT user_id FROM joins WHERE event_id = ? AND came_at IS NOT NULL', e.id)) {
    db.run("INSERT OR IGNORE INTO points (user_id, ref, reason, amount, at) VALUES (?, ?, 'stayed', ?, ?)", user_id, `event:${e.id}`, POINTS.stayed, now);
  }
  db.run('UPDATE joins SET left_at = ? WHERE event_id = ? AND came_at IS NOT NULL AND left_at IS NULL', now, e.id);
  const kg = e.kind === 'Plant' ? null : loads(db, e).reduce((n, w) => n + w.kg, 0);
  db.run("UPDATE events SET status = 'closed', kg = ?, ends_at = MIN(ends_at, ?) WHERE id = ?", kg, now, e.id);
});

export const runs = (db, user) => db.all("SELECT id, name, place, starts_at AS startsAt, status, note, capacity, (SELECT COUNT(*) FROM joins j WHERE j.event_id = events.id AND j.status = 'coming') AS coming FROM events WHERE organiser_id = ? AND status != 'closed' ORDER BY starts_at", user.id);
export const news = (db, user) => db.all('SELECT text, at FROM messages WHERE user_id = ? ORDER BY at DESC, id DESC LIMIT 8', user.id);

// A certificate has its own random address, so only somebody who was given it can open it.
const mornings = (db, user) => db.all("SELECT e.starts_at, j.came_at, j.left_at, o.name AS org FROM joins j JOIN events e ON e.id = j.event_id JOIN orgs o ON o.id = e.org_id WHERE j.user_id = ? AND j.left_at IS NOT NULL ORDER BY e.starts_at", user.id);
export function certCode(db, user) {
  if (!mornings(db, user).length) return null;
  if (!user.cert) { user.cert = randomBytes(12).toString('hex'); db.run('UPDATE users SET cert = ? WHERE id = ?', user.cert, user.id); }
  return user.cert;
}
export function certificate(db, code) {
  const user = /^[0-9a-f]{24}$/.test(code) && db.get('SELECT * FROM users WHERE cert = ?', code), list = user ? mornings(db, user) : [];
  if (!list.length) throw fail(404, 'We did not write this certificate.');
  return {
    sample: isSample(user.email), name: user.name, mornings: list.length, hours: Math.max(1, Math.round(list.reduce((n, m) => n + m.left_at - m.came_at, 0) / HOUR)),
    from: list[0].starts_at, to: list.at(-1).starts_at, orgs: [...new Set(list.map(m => m.org))],
    trees: db.get('SELECT COUNT(*) AS n FROM trees WHERE user_id = ? AND dead = 0', user.id).n,
  };
}

export function results(db, now) {
  const events = db.all(`SELECT e.id, e.kind, e.name, e.place, e.starts_at AS startsAt, e.kg, e.image, e.image_pos AS imagePos, o.name AS org, o.slug, u.email,
    (SELECT COUNT(*) FROM joins j WHERE j.event_id = e.id AND j.came_at IS NOT NULL) AS came FROM events e JOIN orgs o ON o.id = e.org_id LEFT JOIN users u ON u.id = e.organiser_id WHERE e.status = 'closed' ORDER BY e.starts_at DESC, e.id DESC`)
    .filter(e => yearOf(e.startsAt) >= yearOf(now) - 1).map(({ email, ...e }) => ({ ...e, sample: isSample(email) }));
  return { sample: events.some(e => e.sample), events: events.slice(0, 60), kg: events.reduce((n, e) => n + (e.kg || 0), 0), came: events.reduce((n, e) => n + e.came, 0) };
}
export const orgList = db => ({ orgs: db.all('SELECT slug, name FROM orgs ORDER BY id') });
