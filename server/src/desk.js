import { TREE_DAYS } from './config.js';
import { fail } from './fail.js';
import { firstName } from './people.js';

const DAY = 864e5;
const karachi = options => { const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', ...options }); return at => f.format(at); };
export const dayMonth = karachi({ day: 'numeric', month: 'long' });
export const yearOf = at => Number(karachi({ year: 'numeric' })(at));
const monthOf = at => Number(karachi({ month: 'numeric' })(at)) - 1;
const clock = at => {
  const [h, m] = karachi({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })(at).split(':').map(Number);
  return h === 12 && !m ? '12 noon' : `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h === 12 || !m ? (h < 12 ? ' am' : ' pm') : ''}`;
};

const EVENTS = `SELECT e.*, u.name AS organiser,
  (SELECT COUNT(*) FROM joins j WHERE j.event_id = e.id AND j.status = 'coming') AS coming,
  (SELECT COUNT(*) FROM events p WHERE p.organiser_id = e.organiser_id AND p.status = 'closed') AS ran
  FROM events e LEFT JOIN users u ON u.id = e.organiser_id WHERE e.org_id = ?`;

// The four things that must be true before an event goes on the map.
function checks(e) {
  const first = firstName(e.organiser || 'Nobody');
  const plant = e.kind === 'Plant';
  const who = e.hauler_kind === 'Town truck' ? `Town truck, driver ${e.hauler_name}` : plant ? e.hauler_name : e.hauler_kind === 'Kabari only' ? `Kabari ${e.hauler_name}` : `${e.hauler_kind}, ${e.hauler_name}`;
  return [
    { title: plant ? 'Someone waters them' : 'Someone takes the waste', text: e.hauler_name ? who + (e.hauler_at ? `, ${clock(e.hauler_at)}` : '') : 'Nobody is named', ok: !!e.hauler_name },
    { title: 'Permission', text: e.permission || 'Nobody has asked yet', ok: !!e.permission_ok },
    { title: 'Safe for volunteers', text: e.safety || 'Nothing is written', ok: !!e.safety },
    { title: 'The organiser', text: !e.organiser ? 'Nobody is named' : e.ran ? `${first} has run ${e.ran === 1 ? 'one event' : `${e.ran} events`}, closed properly` : `This is the first event ${first} runs`, ok: !!e.organiser },
  ];
}
const ready = e => checks(e).every(c => c.ok);
const stateOf = e => (e.status === 'open' ? 'open' : e.status === 'changes' ? 'changes' : ready(e) ? 'waiting' : 'missing');

const shape = e => ({
  id: e.id, name: e.name, kind: e.kind, place: e.place, startsAt: e.starts_at, capacity: e.capacity, coming: e.coming,
  image: e.image, imagePos: e.image_pos, organiser: e.organiser || '', hauler: { name: e.hauler_name, at: e.hauler_at },
  state: stateOf(e), checks: checks(e),
});

export function deskEvents(db, org) {
  const order = { waiting: 0, missing: 1, changes: 2, open: 3 };
  return db.all(`${EVENTS} AND e.status != 'closed' ORDER BY e.starts_at, e.id`, org.id).map(shape).sort((a, b) => order[a.state] - order[b.state]);
}

const mustOwn = (db, org, id) => {
  const e = /^\d{1,9}$/.test(id) && db.get(`${EVENTS} AND e.id = ?`, org.id, Number(id));
  if (!e) throw fail(404, 'This event is not yours.');
  return e;
};
export const tell = (db, org, userId, ref, text, now) => userId && db.run('INSERT INTO messages (org_id, user_id, ref, text, at) VALUES (?, ?, ?, ?, ?)', org.id, userId, ref, text, now);

export const approve = (db, org, id, now) => db.tx(() => {
  const e = mustOwn(db, org, id);
  if (e.status === 'open') return shape(e);
  if (e.status !== 'waiting') throw fail(409, 'This event is not waiting for a yes.');
  if (!e.hauler_name) throw fail(409, 'Nobody is named to take the waste away, so it cannot open yet.');
  if (!ready(e)) throw fail(409, 'Something is still missing, so it cannot open yet.');
  db.run("UPDATE events SET status = 'open', note = '' WHERE id = ?", e.id);
  tell(db, org, e.organiser_id, `event:${e.id}`, `${org.name} said yes. ${e.name} is on the map.`, now);
  return shape(mustOwn(db, org, id));
});

export const askChange = (db, org, id, note, now) => db.tx(() => {
  const e = mustOwn(db, org, id);
  if (e.status !== 'waiting') throw fail(409, 'This event is not waiting for a yes.');
  const missing = checks(e).filter(c => !c.ok).map(c => `${c.title}: ${c.text}.`).join(' ');
  const text = String(note ?? '').trim().slice(0, 500) || missing || 'Please call us about this event.';
  db.run("UPDATE events SET status = 'changes', note = ? WHERE id = ?", text, e.id);
  tell(db, org, e.organiser_id, `event:${e.id}`, `${e.name} needs a change. ${text}`, now);
  return shape(mustOwn(db, org, id));
});

// Living trees whose photo day has passed without a photo.
export function lateTrees(db, org, now) {
  const done = new Set(db.all('SELECT c.tree_id, c.day FROM tree_checks c JOIN trees t ON t.id = c.tree_id WHERE t.org_id = ?', org.id).map(c => `${c.tree_id}:${c.day}`));
  return db.all('SELECT id, tag, user_id, planted_at FROM trees WHERE org_id = ? AND dead = 0', org.id).flatMap(t => {
    const day = TREE_DAYS.findLast(d => t.planted_at + d * DAY <= now);
    return day && !done.has(`${t.id}:${day}`) ? [{ ...t, day, due: t.planted_at + day * DAY }] : [];
  });
}
export const reminded = (db, org, now) => new Set(db.all("SELECT ref FROM messages WHERE org_id = ? AND ref LIKE 'tree:%' AND at > ?", org.id, now - 7 * DAY).map(m => m.ref));

export const remindTrees = (db, org, now) => db.tx(() => {
  const had = reminded(db, org, now);
  const due = lateTrees(db, org, now).filter(t => t.user_id && !had.has(`tree:${t.id}:${t.day}`));
  for (const t of due) tell(db, org, t.user_id, `tree:${t.id}:${t.day}`, `Tree ${t.tag} is waiting for its day ${t.day} photo.`, now);
  return { sent: due.length };
});

export function today(db, org, now) {
  const events = deskEvents(db, org);
  const next = events.filter(e => e.state === 'open' && e.startsAt > now - DAY / 4).sort((a, b) => a.startsAt - b.startsAt)[0] || null;
  const jobs = [];
  for (const e of events.filter(x => x.state === 'waiting')) {
    const waste = e.checks[0].text, first = firstName(e.organiser);
    jobs.push({ type: 'approve', id: e.id, title: `${e.name} wants a yes`, text: `${dayMonth(e.startsAt)}, ${e.place}. ${first} runs it. ${waste}.`, button: 'Say yes', done: 'It is on the map' });
  }
  for (const e of events.filter(x => x.state === 'missing')) {
    const first = firstName(e.organiser), noHauler = !e.checks[0].ok;
    jobs.push({ type: 'changes', id: e.id, title: noHauler ? `Nobody ${e.kind === 'Plant' ? 'waters the trees' : 'takes the waste'} on ${dayMonth(e.startsAt)}` : `Something is missing for ${dayMonth(e.startsAt)}`,
      text: `${e.name} cannot open until ${noHauler ? 'someone is named' : 'it is complete'}.`, button: noHauler ? `Ask ${first} for a name` : `Ask ${first}`, done: `${first} has your message` });
  }
  const had = reminded(db, org, now), late = lateTrees(db, org, now).filter(t => !had.has(`tree:${t.id}:${t.day}`));
  if (late.length) {
    const oldest = late.reduce((a, b) => (a.due < b.due ? a : b)), ago = Math.floor((now - oldest.due) / DAY);
    const n = late.length, same = late.every(t => t.day === oldest.day);
    jobs.push({ type: 'trees', title: `${n} ${n === 1 ? 'tree has' : 'trees have'} no photo yet`, text: same ? `${n === 1 ? 'Its' : 'Their'} day ${oldest.day} was ${ago < 1 ? 'today' : ago < 14 ? (ago < 5 ? `${ago === 1 ? "yesterday" : `${ago} days ago`}` : "last week") : `${Math.floor(ago / 7)} weeks ago`}.` : 'Their photo day has passed.',
      button: n === 1 ? 'Remind its person' : 'Remind their people', done: `${n} ${n === 1 ? 'reminder' : 'reminders'} written` });
  }
  const tree = db.get('SELECT COUNT(*) AS n, COALESCE(SUM(dead), 0) AS dead FROM trees WHERE org_id = ?', org.id);
  const year = yearOf(now), months = Array(12).fill(0);
  for (const e of db.all("SELECT starts_at, kg FROM events WHERE org_id = ? AND status = 'closed' AND kg IS NOT NULL", org.id)) if (yearOf(e.starts_at) === year) months[monthOf(e.starts_at)] += e.kg;
  const past = db.all("SELECT e.starts_at, (SELECT COUNT(*) FROM joins j WHERE j.event_id = e.id AND j.came_at IS NOT NULL) AS came FROM events e WHERE e.org_id = ? AND e.status = 'closed' AND e.kind != 'Plant'", org.id).filter(e => yearOf(e.starts_at) === year);
  const stats = { came: past.reduce((n, e) => n + e.came, 0), cleanups: past.length, trees: tree.n, died: tree.dead, late: lateTrees(db, org, now).length, open: events.filter(e => e.state === 'open').length };
  const coming = events.slice().sort((a, b) => a.startsAt - b.startsAt).slice(0, 6).map(({ id, name, place, startsAt, state, coming: n, capacity }) => ({ id, name, place, startsAt, state, coming: n, capacity }));
  return { next, jobs, stats, coming, year: { year, months, kg: months.reduce((a, b) => a + b, 0) } };
}
