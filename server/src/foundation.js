import { lateTrees, yearOf } from './desk.js';
import { openEvents } from './events.js';
import { fail } from './fail.js';

const DAY = 864e5;
export const COLOURS = ['#FFCE1B', '#1B7F47', '#0B4F8A', '#C8372D', '#F28A1E', '#FFFFFF'];
export const NAME_MAX = 18;

export const look = o => ({ slug: o.slug, name: o.name, app: o.app_name, colour: o.colour });

// A foundation's own page. No names and no numbers of people.
export function publicPage(db, slug, now) {
  const org = db.get('SELECT * FROM orgs WHERE slug = ?', String(slug));
  if (!org) throw fail(404, 'We do not know this foundation.');
  const year = yearOf(now);
  const done = db.all(`SELECT e.starts_at, e.kg, (SELECT COUNT(*) FROM joins j WHERE j.event_id = e.id AND j.came_at IS NOT NULL) AS came
    FROM events e WHERE e.org_id = ? AND e.status = 'closed' AND e.kind != 'Plant'`, org.id).filter(e => yearOf(e.starts_at) === year);
  const sum = key => done.reduce((n, e) => n + (e[key] || 0), 0);
  const trees = db.get('SELECT COUNT(*) AS n, COALESCE(SUM(dead), 0) AS dead FROM trees WHERE org_id = ?', org.id);
  // A tree counts as alive only while its photos are up to date.
  const alive = trees.n - trees.dead - lateTrees(db, org, now).length;
  const places = JSON.parse(org.places).map(({ tag, ...p }) => {
    const tree = tag && db.get('SELECT planted_at FROM trees WHERE org_id = ? AND tag = ? AND dead = 0', org.id, tag);
    return tree ? { ...p, tag, text: `Tree ${tag}, day ${Math.floor((now - tree.planted_at) / DAY) + 1}` } : tag ? null : p;
  }).filter(Boolean);
  return {
    org: { ...look(org), headline: org.headline || `${org.name} keeps its city clean` },
    year: { cleanups: done.length, came: sum('came'), kg: sum('kg'), trees: trees.n, alive },
    events: openEvents(db, now, { org: org.slug }).slice(0, 3),
    places,
  };
}

const teamOf = (db, org, me) => db.all(`SELECT u.id, u.name, m.title, m.role = 'admin' AS yes FROM members m JOIN users u ON u.id = m.user_id
  WHERE m.org_id = ? AND m.role IN ('admin', 'viewer') ORDER BY u.id`, org.id).map(t => ({ ...t, yes: !!t.yes, you: t.id === me }));

export const brand = (db, org, me, now) => ({ org: org.name, look: look(org), team: teamOf(db, org, me), events: openEvents(db, now, { org: org.slug }).slice(0, 3) });

// yes: the ids of the people who can approve. Nobody can take away their own yes, so somebody is always left who can.
export const changeBrand = (db, org, me, body) => db.tx(() => {
  const name = String(body.name ?? '').replace(/\s+/g, ' ').trim();
  if (!name) throw fail(400, 'Write the name people see in the app.');
  if ([...name].length > NAME_MAX) throw fail(400, `The name can have ${NAME_MAX} letters.`);
  if (!COLOURS.includes(body.colour)) throw fail(400, 'Pick one of the six colours.');
  const team = teamOf(db, org, me);
  if (!Array.isArray(body.yes) || !body.yes.every(id => team.some(t => t.id === id))) throw fail(400, 'Pick people from your own team.');
  if (!body.yes.includes(me)) throw fail(409, 'You cannot take away your own yes. Ask somebody else who can approve.');
  db.run('UPDATE orgs SET app_name = ?, colour = ? WHERE id = ?', name, body.colour, org.id);
  for (const t of team) db.run('UPDATE members SET role = ? WHERE org_id = ? AND user_id = ?', body.yes.includes(t.id) ? 'admin' : 'viewer', org.id, t.id);
  return { look: look(db.get('SELECT * FROM orgs WHERE id = ?', org.id)), team: teamOf(db, org, me) };
});
