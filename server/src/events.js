import { fail } from './fail.js';

// What the public may see of an event. Phone numbers never leave the server from here.
const PUBLIC = `
  SELECT e.*, o.slug AS org_slug, o.name AS org_name, o.app_name AS org_app, o.colour AS org_colour, u.name AS organiser,
    (SELECT COUNT(*) FROM joins j WHERE j.event_id = e.id AND j.status = 'coming') AS coming
  FROM events e JOIN orgs o ON o.id = e.org_id LEFT JOIN users u ON u.id = e.organiser_id
  WHERE e.status = 'open'`;
const FRESH = 60 * 864e5; // a place turns grey again after this long

export const shape = e => ({
  id: e.id, kind: e.kind, name: e.name, place: e.place, spot: e.spot, need: e.need, bring: e.bring, supplies: e.supplies,
  mapX: e.map_x, mapY: e.map_y, startsAt: e.starts_at, endsAt: e.ends_at,
  capacity: e.capacity, coming: e.coming, left: Math.max(0, e.capacity - e.coming),
  image: e.image, imagePos: e.image_pos,
  hauler: { kind: e.hauler_kind, name: e.hauler_name, at: e.hauler_at },
  organiser: e.organiser || '', org: { slug: e.org_slug, name: e.org_name, app: e.org_app, colour: e.org_colour },
});

export function openEvents(db, now, { kind, q, org } = {}) {
  const words = String(q ?? '').trim().toLowerCase();
  return db.all(`${PUBLIC} AND e.ends_at > ? ORDER BY e.starts_at, e.id`, now).map(shape)
    .filter(e => (!kind || e.kind === kind) && (!org || e.org.slug === org) && `${e.name} ${e.place} ${e.spot}`.toLowerCase().includes(words));
}
export const cleanPlaces = (db, now) =>
  db.all("SELECT map_x, map_y FROM events WHERE status = 'closed' AND ends_at > ? AND ends_at <= ? ORDER BY ends_at", now - FRESH, now).map(e => [e.map_x, e.map_y]);

export function openEvent(db, id) {
  const row = /^\d{1,9}$/.test(id) && db.get(`${PUBLIC} AND e.id = ?`, Number(id));
  if (!row) throw fail(404, 'This event is not on the map.');
  return row;
}

// Which number a person is among those coming, or among those waiting.
export function placeOf(db, eventId, userId) {
  const mine = db.get('SELECT rowid AS r, status, joined_at, team FROM joins WHERE event_id = ? AND user_id = ?', eventId, userId);
  if (!mine || mine.status === 'not_coming') return null;
  const { n } = db.get('SELECT COUNT(*) AS n FROM joins WHERE event_id = ? AND status = ? AND (joined_at < ? OR (joined_at = ? AND rowid <= ?))', eventId, mine.status, mine.joined_at, mine.joined_at, mine.r);
  return { status: mine.status, number: n, team: mine.team };
}

export const join = (db, event, userId, now) => db.tx(() => {
  if (event.ends_at <= now) throw fail(410, 'This morning is over. Look at the map for the next one.');
  const already = placeOf(db, event.id, userId);
  if (already) return already;
  const { n } = db.get("SELECT COUNT(*) AS n FROM joins WHERE event_id = ? AND status = 'coming'", event.id);
  db.run('DELETE FROM joins WHERE event_id = ? AND user_id = ?', event.id, userId);
  db.run('INSERT INTO joins (event_id, user_id, status, joined_at) VALUES (?, ?, ?, ?)', event.id, userId, n < event.capacity ? 'coming' : 'waiting', now);
  return placeOf(db, event.id, userId);
});

// The Saturday question. A no gives the place to the first person waiting.
export const answer = (db, event, userId, coming, now) => db.tx(() => {
  const mine = db.get('SELECT status, came_at FROM joins WHERE event_id = ? AND user_id = ?', event.id, userId);
  if (!mine) throw fail(404, 'You have not joined this event.');
  if (coming) {
    const place = join(db, event, userId, now);
    db.run('UPDATE joins SET confirmed = 1 WHERE event_id = ? AND user_id = ?', event.id, userId);
    return place;
  }
  if (mine.came_at) throw fail(409, 'You are already checked in.');
  db.run("UPDATE joins SET status = 'not_coming', confirmed = 1 WHERE event_id = ? AND user_id = ?", event.id, userId);
  if (mine.status === 'coming') {
    const next = db.get("SELECT user_id FROM joins WHERE event_id = ? AND status = 'waiting' ORDER BY joined_at, rowid LIMIT 1", event.id);
    if (next) {
      db.run("UPDATE joins SET status = 'coming' WHERE event_id = ? AND user_id = ?", event.id, next.user_id);
      db.run('INSERT INTO messages (org_id, user_id, ref, text, at) VALUES (?, ?, ?, ?, ?)', event.org_id, next.user_id, `event:${event.id}`, `A place is free. You are coming to ${event.name}.`, now);
    }
  }
  return null;
});
