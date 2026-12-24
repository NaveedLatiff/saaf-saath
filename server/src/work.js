// The Sunday itself: before photo, bags, after photo, points. And what the phone app shows about a person.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BAG_GOAL, DATA_DIR, POINTS, TREE_DAYS, levelOf } from './config.js';
import { tell } from './desk.js';
import { fail } from './fail.js';
import { limit } from './limit.js';
import { firstName, isSample } from './people.js';

const PHOTOS = join(DATA_DIR, 'photos'), DAY = 864e5;
// The first bytes say what a file really is.
function typeOf(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}

function mineAt(db, event, user) {
  const mine = db.get('SELECT team, came_at, left_at FROM joins WHERE event_id = ? AND user_id = ? AND came_at IS NOT NULL', event.id, user.id);
  if (!mine) throw fail(403, 'Scan the board at the gate first.');
  return mine;
}
const totalPoints = (db, user) => db.get('SELECT COALESCE(SUM(amount), 0) AS n FROM points WHERE user_id = ?', user.id).n;
const timesCame = (db, user) => db.get('SELECT COUNT(*) AS n FROM joins WHERE user_id = ? AND came_at IS NOT NULL', user.id).n;

export function day(db, event, user) {
  const { team, left_at } = mineAt(db, event, user);
  const photo = kind => db.get('SELECT id FROM photos WHERE event_id = ? AND team = ? AND kind = ? ORDER BY at DESC, rowid DESC LIMIT 1', event.id, team, kind)?.id || null;
  return {
    team, bags: db.get('SELECT COUNT(*) AS n FROM bag_taps WHERE event_id = ? AND team = ?', event.id, team).n, goal: BAG_GOAL,
    before: photo('before'), after: photo('after'), done: !!left_at, came: timesCame(db, user),
    points: db.get('SELECT COALESCE(SUM(amount), 0) AS n FROM points WHERE user_id = ? AND ref = ?', user.id, `event:${event.id}`).n,
  };
}

// The id is made on the phone, so a tap that is sent twice counts once.
export function addBag(db, event, user, id, now) {
  const { team, left_at } = mineAt(db, event, user);
  if (left_at) throw fail(409, 'You already finished this morning.');
  if (!/^[\w-]{16,64}$/.test(String(id ?? ''))) throw fail(400, 'We could not read that.');
  if (!limit(`bags:${event.id}:${user.id}`, 120, 36e5, now)) throw fail(429, 'That is a lot of bags. Wait a little.');
  db.run('INSERT OR IGNORE INTO bag_taps (id, event_id, team, user_id, at) VALUES (?, ?, ?, ?, ?)', id, event.id, team, user.id, now);
  return day(db, event, user);
}

export function addPhoto(db, event, user, kind, body, now) {
  const { team, left_at } = mineAt(db, event, user);
  if (left_at) throw fail(409, 'You already finished this morning.');
  if (!['before', 'after'].includes(kind)) throw fail(400, 'We could not read that.');
  if (kind === 'after' && !day(db, event, user).before) throw fail(409, 'The before photo comes first.');
  const type = Buffer.isBuffer(body) && typeOf(body);
  if (!type) throw fail(400, 'Use a JPEG, PNG or WebP photo.');
  if (!limit(`photo:${user.id}`, 30, 36e5, now)) throw fail(429, 'That is a lot of photos. Wait a little.');
  const id = `${randomBytes(16).toString('hex')}.${type}`;
  mkdirSync(PHOTOS, { recursive: true });
  writeFileSync(join(PHOTOS, id), body);
  db.run('INSERT INTO photos (id, event_id, team, user_id, kind, at) VALUES (?, ?, ?, ?, ?, ?)', id, event.id, team, user.id, kind, now);
  return day(db, event, user);
}
// The loaded truck, from the organiser
export function addTruckPhoto(db, event, user, body, now) {
  if (event.status !== 'open') throw fail(409, 'This event is not open.');
  const type = Buffer.isBuffer(body) && typeOf(body);
  if (!type) throw fail(400, 'Use a JPEG, PNG or WebP photo.');
  if (!limit(`photo:${user.id}`, 30, 36e5, now)) throw fail(429, 'That is a lot of photos. Wait a little.');
  const id = `${randomBytes(16).toString('hex')}.${type}`;
  mkdirSync(PHOTOS, { recursive: true });
  writeFileSync(join(PHOTOS, id), body);
  db.run("INSERT INTO photos (id, event_id, user_id, kind, at) VALUES (?, ?, ?, 'truck', ?)", id, event.id, user.id, now);
}
// Is the tree alive? Only the volunteer who looks after it, or an admin of its foundation, can say so, and always with a photo.
const treeOf = (db, tag) => { const t = db.get('SELECT * FROM trees WHERE tag = ?', String(tag)); if (!t) throw fail(404, 'We do not know this tree.'); return t; };
const looksAfter = (db, t, user) => !!user && (t.user_id === user.id || !!db.get("SELECT 1 AS ok FROM members WHERE org_id = ? AND user_id = ? AND role = 'admin'", t.org_id, user.id));
const dueDay = (db, t, now) => {
  const day = TREE_DAYS.findLast(d => t.planted_at + d * DAY <= now);
  return day && !t.dead && !db.get('SELECT 1 AS ok FROM tree_checks WHERE tree_id = ? AND day = ?', t.id, day) ? day : null;
};
export function treeCare(db, tag, user, now) {
  const t = treeOf(db, tag);
  return looksAfter(db, t, user) ? { due: dueDay(db, t, now), photo: !!db.get('SELECT 1 AS ok FROM tree_checks WHERE tree_id = ? AND photo_id IS NOT NULL', t.id) } : null;
}
export function checkTree(db, tag, user, state, body, now) {
  const t = treeOf(db, tag);
  if (!looksAfter(db, t, user)) throw fail(403, 'Only the person who looks after this tree can send its photo.');
  if (!['alive', 'weak', 'dead'].includes(state)) throw fail(400, 'We could not read that.');
  if (t.dead) throw fail(409, 'This tree has died already.');
  const due = dueDay(db, t, now);
  // A tree can die on any day. The other photos have their day.
  if (state !== 'dead' && !due) throw fail(409, 'The next photo is not due yet.');
  const type = Buffer.isBuffer(body) && typeOf(body);
  if (!type) throw fail(400, 'Use a JPEG, PNG or WebP photo.');
  if (!limit(`photo:${user.id}`, 30, 36e5, now)) throw fail(429, 'That is a lot of photos. Wait a little.');
  const id = `${randomBytes(16).toString('hex')}.${type}`, day = due || TREE_DAYS.findLast(d => t.planted_at + d * DAY <= now) || TREE_DAYS[0];
  mkdirSync(PHOTOS, { recursive: true });
  writeFileSync(join(PHOTOS, id), body);
  db.tx(() => {
    db.run("INSERT INTO photos (id, tree_id, user_id, kind, at) VALUES (?, ?, ?, 'tree', ?)", id, t.id, user.id, now);
    db.run('INSERT OR REPLACE INTO tree_checks (tree_id, day, state, photo_id, at) VALUES (?, ?, ?, ?, ?)', t.id, day, state, id, now);
    if (state === 'dead') db.run('UPDATE trees SET dead = 1 WHERE id = ?', t.id);
    else if (t.user_id === user.id) db.run("INSERT OR IGNORE INTO points (user_id, ref, reason, amount, at) VALUES (?, ?, 'tree', ?, ?)", user.id, `tree:${t.id}:${day}`, POINTS[`tree${day}`], now);
    if (state !== 'alive') for (const m of db.all("SELECT user_id FROM members WHERE org_id = ? AND role = 'admin'", t.org_id)) tell(db, { id: t.org_id }, m.user_id, `check:${t.id}:${day}`, `Tree ${t.tag}, ${t.place}, ${state === 'dead' ? 'died' : 'is weak'}. There is a photo.`, now);
  });
}
export function treePhoto(db, tag, user) {
  const t = treeOf(db, tag), id = looksAfter(db, t, user) && db.get('SELECT photo_id FROM tree_checks WHERE tree_id = ? AND photo_id IS NOT NULL ORDER BY at DESC LIMIT 1', t.id)?.photo_id;
  if (!id || !existsSync(join(PHOTOS, id))) throw fail(404, 'There is no photo yet.');
  return { name: id, root: PHOTOS };
}
export const treesDue = (db, user, now) => db.all('SELECT * FROM trees WHERE user_id = ? AND dead = 0 ORDER BY planted_at', user.id).map(t => ({ tag: t.tag, place: t.place, day: dueDay(db, t, now) })).filter(t => t.day);
export function photoFile(db, event, id) {
  if (!db.get('SELECT 1 AS ok FROM photos WHERE id = ? AND event_id = ?', id, event.id) || !existsSync(join(PHOTOS, id))) throw fail(404, 'This photo is gone.');
  return { name: id, root: PHOTOS };
}
export const cameTo = (db, event, user) => mineAt(db, event, user);

export function finish(db, event, user, now) {
  mineAt(db, event, user);
  const d = day(db, event, user);
  if (!d.before || !d.after || !d.bags) throw fail(409, 'First the before photo, the bags and the after photo.');
  db.tx(() => {
    db.run('UPDATE joins SET left_at = ? WHERE event_id = ? AND user_id = ? AND left_at IS NULL', now, event.id, user.id);
    db.run("INSERT OR IGNORE INTO points (user_id, ref, reason, amount, at) VALUES (?, ?, 'stayed', ?, ?)", user.id, `event:${event.id}`, POINTS.stayed, now);
  });
  return day(db, event, user);
}

export function mine(db, user, now) {
  const came = timesCame(db, user);
  const tree = db.get('SELECT * FROM trees WHERE user_id = ? AND dead = 0 ORDER BY planted_at DESC LIMIT 1', user.id);
  return {
    name: user.name, guest: !user.email, points: totalPoints(db, user), came,
    level: db.get('SELECT level FROM levels WHERE user_id = ? LIMIT 1', user.id)?.level || (came >= 3 ? 'Saathi' : levelOf(came)),
    events: db.all(`SELECT e.id, e.name, e.place, e.starts_at AS startsAt, j.status, j.came_at IS NOT NULL AS here, j.left_at IS NOT NULL AS done
      FROM joins j JOIN events e ON e.id = j.event_id WHERE j.user_id = ? AND j.status != 'not_coming' AND e.status = 'open' AND e.ends_at > ? ORDER BY e.starts_at`, user.id, now),
    tree: tree ? { tag: tree.tag, home: tree.home, days: Math.floor((now - tree.planted_at) / DAY) + 1 } : null,
  };
}
// First names only, and nobody who asked to be hidden.
export const league = (db, user) => ({
  people: db.all('SELECT u.id, u.name, u.email, SUM(p.amount) AS points FROM points p JOIN users u ON u.id = p.user_id WHERE u.show_name = 1 GROUP BY u.id ORDER BY points DESC, u.id LIMIT 20')
    .map(p => ({ name: firstName(p.name), points: p.points, me: p.id === user?.id, sample: isSample(p.email) })),
});
