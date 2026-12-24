// People, trees and the year: what a foundation has to show for its Sundays.
import { TREE_DAYS, levelOf } from './config.js';
import { dayMonth, lateTrees, reminded, tell, yearOf } from './desk.js';
import { fail } from './fail.js';
import { firstName } from './people.js';

const DAY = 864e5, HOUR = 36e5;
export const LEAD_AFTER = 5; // events before somebody can lead a team

// People. Phone numbers stay on the server.
const PEOPLE = `SELECT u.id, u.name, l.level AS given, COUNT(*) AS events, SUM(MAX(0, COALESCE(j.left_at, j.came_at) - j.came_at)) AS stayed, MAX(e.starts_at) AS last
  FROM joins j JOIN events e ON e.id = j.event_id JOIN users u ON u.id = j.user_id LEFT JOIN levels l ON l.org_id = e.org_id AND l.user_id = u.id
  WHERE e.org_id = ? AND j.came_at IS NOT NULL`;
const person = p => {
  const earned = levelOf(p.events), canLead = !p.given && p.events >= LEAD_AFTER;
  // Leader and Organiser need the foundation's yes, whatever the number of events.
  return { id: p.id, name: p.name, level: p.given || (canLead ? 'Saathi' : earned), events: p.events, hours: Math.round(p.stayed / HOUR), last: p.last, canLead };
};
export const people = (db, org) => ({ org: org.name, people: db.all(`${PEOPLE} GROUP BY u.id ORDER BY u.id`, org.id).map(person) });

export const makeLeader = (db, org, id, now) => db.tx(() => {
  const find = () => { const p = /^\d{1,9}$/.test(id) && db.get(`${PEOPLE} AND u.id = ? GROUP BY u.id`, org.id, Number(id)); return p && person(p); };
  const p = find();
  if (!p) throw fail(404, 'This person has not come to one of your events.');
  if (p.level === 'Leader' || p.level === 'Organiser') return p;
  if (!p.canLead) throw fail(409, `${firstName(p.name)} needs ${LEAD_AFTER} events first.`);
  db.run("INSERT INTO levels (org_id, user_id, level) VALUES (?, ?, 'Leader')", org.id, p.id);
  tell(db, org, p.id, 'level', `${org.name} made you a leader. You can lead a team now.`, now);
  return find();
});

// Trees, in the order they were planted
const TREES = 'SELECT t.*, u.name AS person, u.show_name FROM trees t LEFT JOIN users u ON u.id = t.user_id';
const personOf = t => (t.person && t.show_name ? firstName(t.person) : '');

export function trees(db, org, now) {
  const late = new Map(lateTrees(db, org, now).map(t => [t.id, t])), had = reminded(db, org, now);
  const ended = new Map(db.all("SELECT c.tree_id, c.day FROM tree_checks c JOIN trees t ON t.id = c.tree_id WHERE t.org_id = ? AND c.state = 'dead'", org.id).map(c => [c.tree_id, c.day]));
  const again = new Map(db.all("SELECT ref, text FROM messages WHERE org_id = ? AND ref LIKE 'replant:%'", org.id).map(m => [m.ref, m.text]));
  const shot = new Set(db.all('SELECT DISTINCT c.tree_id FROM tree_checks c JOIN trees t ON t.id = c.tree_id WHERE t.org_id = ? AND c.photo_id IS NOT NULL', org.id).map(c => c.tree_id));
  return { org: org.name, trees: db.all(`${TREES} WHERE t.org_id = ? ORDER BY t.id`, org.id).map(t => {
    const l = late.get(t.id);
    return {
      tag: t.tag, photo: shot.has(t.id), state: t.dead ? 'died' : l ? 'late' : 'alive', home: t.home, place: t.place, person: firstName(t.person || ''), note: t.note,
      day: ended.get(t.id) || l?.day || null, daysLate: l ? Math.floor((now - l.due) / DAY) : 0,
      asked: l ? had.has(`tree:${t.id}:${l.day}`) : again.has(`replant:${t.id}`),
    };
  }) };
}
const own = (db, org, tag) => {
  const t = db.get(`${TREES} WHERE t.org_id = ? AND t.tag = ?`, org.id, String(tag));
  if (!t) throw fail(404, 'This tree is not yours.');
  return t;
};
export const remindOne = (db, org, tag, now) => db.tx(() => {
  const t = own(db, org, tag), l = lateTrees(db, org, now).find(x => x.id === t.id);
  if (!l) throw fail(409, 'The photo of this tree is not late.');
  if (!t.user_id) throw fail(409, 'Nobody looks after this tree yet.');
  const ref = `tree:${t.id}:${l.day}`;
  if (!reminded(db, org, now).has(ref)) tell(db, org, t.user_id, ref, `Tree ${t.tag} is waiting for its day ${l.day} photo.`, now);
  return { text: `${firstName(t.person)} has a reminder` };
});
// Asks the organiser of the next planting morning to bring one more tree.
export const replant = (db, org, tag, now) => db.tx(() => {
  const t = own(db, org, tag), ref = `replant:${t.id}`;
  if (!t.dead) throw fail(409, 'This tree is alive.');
  if (db.get('SELECT 1 AS ok FROM messages WHERE org_id = ? AND ref = ?', org.id, ref)) return { text: 'The organiser has been asked' };
  const e = db.get("SELECT * FROM events WHERE org_id = ? AND kind = 'Plant' AND status = 'open' AND starts_at > ? AND organiser_id IS NOT NULL ORDER BY starts_at LIMIT 1", org.id, now);
  if (!e) throw fail(409, 'No planting morning is on the map. Start one first.');
  tell(db, org, e.organiser_id, ref, `Please bring one more tree to ${e.name}. Tree ${t.tag} in ${t.place} died.`, now);
  return { text: `Asked for ${dayMonth(e.starts_at)}` };
});

// The page behind the QR code on a tree. Anybody can open it, so it shows a first name at most.
const byTag = (db, tag) => {
  const t = db.get(`${TREES} WHERE t.tag = ?`, String(tag));
  if (!t) throw fail(404, 'We do not know this tree. Check the number on the tag.');
  return t;
};
export function treePage(db, tag, now) {
  const t = byTag(db, tag), seen = new Map(db.all('SELECT day, state FROM tree_checks WHERE tree_id = ?', t.id).map(c => [c.day, c.state]));
  const checks = TREE_DAYS.map(day => ({ day, due: t.planted_at + day * DAY, state: seen.get(day) || null }));
  return { tree: {
    tag: t.tag, species: t.species, home: t.home, place: t.place, person: personOf(t), dead: !!t.dead,
    plantedAt: t.planted_at, day: Math.floor((now - t.planted_at) / DAY) + 1, checks, wateredAt: t.watered_at,
  } };
}
export function water(db, tag, now) {
  const t = byTag(db, tag);
  if (t.dead) throw fail(409, 'This tree has died.');
  db.run('UPDATE trees SET watered_at = ? WHERE id = ?', now, t.id);
  return treePage(db, tag, now);
}
// One message a day for each tree, however many people press the button.
export const reportTree = (db, tag, now) => db.tx(() => {
  const t = byTag(db, tag), ref = `help:${t.id}`, org = { id: t.org_id };
  if (!db.get('SELECT 1 AS ok FROM messages WHERE ref = ? AND at > ?', ref, now - DAY)) {
    const to = new Set(db.all("SELECT user_id FROM members WHERE org_id = ? AND role = 'admin'", t.org_id).map(m => m.user_id));
    if (t.user_id) to.add(t.user_id);
    for (const user of to) tell(db, org, user, ref, `Somebody says something is wrong with tree ${t.tag}, ${t.place}.`, now);
  }
  return { ok: true };
});

// The report: one year of cleanups. In January, before the first one, it shows the year before.
export function report(db, org, now) {
  const all = db.all(`SELECT e.id, e.name, e.starts_at, e.kg, (SELECT COUNT(*) FROM joins j WHERE j.event_id = e.id AND j.came_at IS NOT NULL) AS came
    FROM events e WHERE e.org_id = ? AND e.status = 'closed' AND e.kind != 'Plant' ORDER BY e.starts_at`, org.id);
  const year = all.length ? yearOf(all.at(-1).starts_at) : yearOf(now);
  const rows = all.filter(e => yearOf(e.starts_at) === year);
  const sum = key => rows.reduce((n, e) => n + (e[key] || 0), 0);
  const died = db.get('SELECT COUNT(*) AS n FROM trees WHERE org_id = ? AND dead = 1', org.id).n;
  const words = db.get('SELECT wrong, after FROM reports WHERE org_id = ? AND year = ?', org.id, year);
  return {
    org: org.name, year, kg: sum('kg'), came: sum('came'), rows: rows.map(e => ({ id: e.id, name: e.name, at: e.starts_at, came: e.came, kg: e.kg || 0 })),
    wrong: words?.wrong || (died ? `${died} ${died === 1 ? 'tree' : 'trees'} died.` : ''), after: words?.after || '',
  };
}
