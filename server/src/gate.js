import { POINTS, TEAM_SIZE } from './config.js';
import { say } from './live.js';
import { firstName } from './people.js';

const TASKS = {
  Clean: ['Bags, from the wall to the truck', 'Loose garbage, along the wall', 'Paper and card, by the road', 'Plastic, from the gate to the bins', 'Sweeping, behind the others', 'The corner, and what is left'],
  Plant: ['Carry the saplings to the pits', 'Plant, and fix the guards', 'Water, and tie the tags'],
  Sort: ['Plastic, into the blue pile', 'Paper and card, tied in bundles', 'Metal, and what is left'],
};
export const taskOf = (kind, no) => TASKS[kind][(no - 1) % TASKS[kind].length];

const teamSizes = (db, event) => {
  const n = Array(Math.ceil(event.capacity / TEAM_SIZE)).fill(0);
  for (const r of db.all('SELECT team, COUNT(*) AS n FROM joins WHERE event_id = ? AND came_at IS NOT NULL AND team IS NOT NULL GROUP BY team', event.id)) n[r.team - 1] = r.n;
  return n;
};

// What the big screen shows when it opens. First names only.
export function screenState(db, event) {
  const teams = teamSizes(db, event);
  const names = db.all('SELECT u.name, j.team FROM joins j JOIN users u ON u.id = j.user_id WHERE j.event_id = ? AND j.came_at IS NOT NULL ORDER BY j.came_at DESC, j.rowid DESC LIMIT 6', event.id);
  return { here: teams.reduce((a, b) => a + b, 0), teams, last: names[0]?.team || null, names: names.map(r => firstName(r.name)).reverse() };
}

export function checkIn(db, event, user, now) {
  let isNew = false;
  const team = db.tx(() => {
    const mine = db.get('SELECT came_at, team FROM joins WHERE event_id = ? AND user_id = ?', event.id, user.id);
    if (mine?.came_at) return mine.team;
    isNew = true;
    const sizes = teamSizes(db, event), no = sizes.indexOf(Math.min(...sizes)) + 1;
    db.run('INSERT OR IGNORE INTO teams (event_id, no, task) VALUES (?, ?, ?)', event.id, no, taskOf(event.kind, no));
    db.run(`INSERT INTO joins (event_id, user_id, status, joined_at, confirmed, came_at, team) VALUES (?, ?, 'coming', ?, 1, ?, ?)
      ON CONFLICT (event_id, user_id) DO UPDATE SET status = 'coming', confirmed = 1, came_at = excluded.came_at, team = excluded.team`, event.id, user.id, now, now, no);
    db.run("INSERT OR IGNORE INTO points (user_id, ref, reason, amount, at) VALUES (?, ?, 'arrived', ?, ?)", user.id, `event:${event.id}`, POINTS.arrived, now);
    return no;
  });
  const { task, leader } = db.get('SELECT task, leader FROM teams WHERE event_id = ? AND no = ?', event.id, team);
  const state = screenState(db, event);
  if (isNew) say(event.id, 'arrived', { ...state, name: firstName(user.name), team });
  return { name: firstName(user.name), here: state.here, team, task, leader, size: state.teams[team - 1] };
}
