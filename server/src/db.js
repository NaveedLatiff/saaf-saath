import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './config.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS orgs (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  app_name TEXT NOT NULL, colour TEXT NOT NULL DEFAULT '#FFCE1B'
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, phone TEXT UNIQUE, name TEXT NOT NULL DEFAULT '',
  verified INTEGER NOT NULL DEFAULT 0, show_name INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS members (
  org_id INTEGER NOT NULL REFERENCES orgs(id), user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin','organiser','viewer')),
  title TEXT NOT NULL DEFAULT '', PRIMARY KEY (org_id, user_id)
);
-- The level a foundation has given a person. Five events make somebody ready to lead, a yes makes them a leader.
CREATE TABLE IF NOT EXISTS levels (
  org_id INTEGER NOT NULL REFERENCES orgs(id), user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('Leader','Organiser')), PRIMARY KEY (org_id, user_id)
);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs(id),
  kind TEXT NOT NULL CHECK (kind IN ('Clean','Plant','Sort')),
  name TEXT NOT NULL, place TEXT NOT NULL, need TEXT NOT NULL DEFAULT '',
  map_x REAL NOT NULL, map_y REAL NOT NULL,
  lat REAL, lng REAL,
  starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 5 AND 500),
  hauler_kind TEXT NOT NULL, hauler_name TEXT NOT NULL, hauler_phone TEXT NOT NULL,
  hauler_here INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','changes','open','closed')),
  permission TEXT NOT NULL DEFAULT '', permission_ok INTEGER NOT NULL DEFAULT 0, safety TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '', image_pos TEXT NOT NULL DEFAULT '50% 50%',
  note TEXT NOT NULL DEFAULT '',
  organiser_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  kg REAL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS joins (
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('coming','waiting','not_coming')), joined_at INTEGER NOT NULL,
  confirmed INTEGER NOT NULL DEFAULT 0, came_at INTEGER, left_at INTEGER, team INTEGER,
  PRIMARY KEY (event_id, user_id)
);
CREATE TABLE IF NOT EXISTS teams (
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, no INTEGER NOT NULL, leader TEXT NOT NULL DEFAULT '',
  task TEXT NOT NULL, bags INTEGER NOT NULL DEFAULT 0, short INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (event_id, no)
);
CREATE TABLE IF NOT EXISTS bag_taps (id TEXT PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, team INTEGER NOT NULL, user_id INTEGER, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY, event_id INTEGER REFERENCES events(id) ON DELETE CASCADE, tree_id INTEGER, team INTEGER, user_id INTEGER,
  kind TEXT NOT NULL CHECK (kind IN ('before','after','truck','tree')), at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS weights (event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, material TEXT NOT NULL, kg REAL NOT NULL, rate REAL NOT NULL, PRIMARY KEY (event_id, material));
CREATE TABLE IF NOT EXISTS trees (
  id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs(id), event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
  tag TEXT UNIQUE NOT NULL, species TEXT NOT NULL DEFAULT 'Neem', home TEXT NOT NULL, place TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL, planted_at INTEGER NOT NULL, dead INTEGER NOT NULL DEFAULT 0, watered_at INTEGER
);
CREATE TABLE IF NOT EXISTS tree_checks (tree_id INTEGER NOT NULL REFERENCES trees(id) ON DELETE CASCADE, day INTEGER NOT NULL, state TEXT NOT NULL CHECK (state IN ('alive','weak','dead')), photo_id TEXT, at INTEGER NOT NULL, PRIMARY KEY (tree_id, day));
CREATE TABLE IF NOT EXISTS points (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, ref TEXT NOT NULL, reason TEXT NOT NULL, amount INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user_id, ref, reason));
-- What the foundation or the system tells a person. The phone app shows these.
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, org_id INTEGER NOT NULL REFERENCES orgs(id), user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, ref TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, at INTEGER NOT NULL);
-- The words a foundation adds to its report.
CREATE TABLE IF NOT EXISTS reports (org_id INTEGER NOT NULL REFERENCES orgs(id), year INTEGER NOT NULL, wrong TEXT NOT NULL DEFAULT '', after TEXT NOT NULL DEFAULT '', PRIMARY KEY (org_id, year));
-- Organisations that asked for an account.
CREATE TABLE IF NOT EXISTS asks (id INTEGER PRIMARY KEY, org TEXT NOT NULL, phone TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS joins_user ON joins(user_id);
CREATE INDEX IF NOT EXISTS events_status ON events(status, starts_at);
`;

// Columns added after the first version. An older database gets them when it opens.
const ADDED = [
  ['users', 'cert', 'TEXT'], // the address of the certificate
  ['users', 'email', 'TEXT'], // empty for somebody who gave only a name at the gate
  ['users', 'password', 'TEXT'], // salt:hash
  ['events', 'hauler_at', 'INTEGER'], // when the waste is taken
  ['events', 'spot', "TEXT NOT NULL DEFAULT ''"], // how you would tell a friend: behind the girls school
  ['events', 'bring', "TEXT NOT NULL DEFAULT ''"],
  ['events', 'supplies', "TEXT NOT NULL DEFAULT ''"],
  ['trees', 'note', "TEXT NOT NULL DEFAULT ''"], // why it died
  ['asks', 'parts', "TEXT NOT NULL DEFAULT ''"], // which parts of the app they want
  ['orgs', 'headline', "TEXT NOT NULL DEFAULT ''"], // the first line of the foundation's page
  ['orgs', 'places', "TEXT NOT NULL DEFAULT '[]'"], // JSON: pictures of the places it keeps
];

export function openDb(file) {
  if (!file) { mkdirSync(join(DATA_DIR, 'photos'), { recursive: true }); file = join(DATA_DIR, 'saaf.db'); }
  const raw = new DatabaseSync(file);
  raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
  raw.exec(SCHEMA);
  for (const [table, column, type] of ADDED) {
    if (!raw.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === column)) raw.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
  raw.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email)');
  const cache = new Map();
  const st = sql => { if (!cache.has(sql)) cache.set(sql, raw.prepare(sql)); return cache.get(sql); };
  let depth = 0;
  return {
    raw,
    close: () => raw.close(),
    get: (sql, ...a) => st(sql).get(...a),
    all: (sql, ...a) => st(sql).all(...a),
    run: (sql, ...a) => st(sql).run(...a),
    // everything inside happens, or nothing does
    tx(fn) {
      if (depth) return fn();
      raw.exec('BEGIN IMMEDIATE'); depth++;
      try { const r = fn(); raw.exec('COMMIT'); return r; } catch (e) { raw.exec('ROLLBACK'); throw e; } finally { depth--; }
    },
  };
}
