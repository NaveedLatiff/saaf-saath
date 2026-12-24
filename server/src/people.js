import { randomBytes } from 'node:crypto';
import { fail } from './fail.js';
import { limit } from './limit.js';
import { hashPassword, passwordOk } from './passwords.js';
import { sha } from './tokens.js';

const MINUTE = 60e3, SESSION = 90 * 864e5;
const COOKIE = 'saaf';

export function cleanPhone(input) {
  let d = String(input ?? '').replace(/\D/g, '');
  if (d.startsWith('0092')) d = d.slice(4); else if (d.startsWith('92')) d = d.slice(2); else if (d.startsWith('0')) d = d.slice(1);
  if (!/^3\d{9}$/.test(d)) throw fail(400, 'The number needs 11 digits, like 0300 555 0143.');
  return `+92${d}`;
}
export function cleanName(input) {
  const name = String(input ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();
  if (!/\p{L}/u.test(name)) throw fail(400, 'Write your name, so your team can call you.');
  return [...name].slice(0, 40).join('').trim();
}
// The people and events that come with the project, not real ones
export const isSample = email => !!email?.endsWith('@example.com');
export const firstName = name => name.split(' ')[0];

function cleanEmail(input) {
  const email = String(input ?? '').trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]+$/.test(email)) throw fail(400, 'Write your email, like ayesha@example.com.');
  return email;
}
const userByEmail = (db, email) => db.get('SELECT * FROM users WHERE email = ?', email);

// Somebody at the gate with a name only. They can sign up later and keep their points.
export function addGuest(db, name, now) {
  const id = Number(db.run('INSERT INTO users (name, created_at) VALUES (?, ?)', cleanName(name), now).lastInsertRowid);
  return db.get('SELECT * FROM users WHERE id = ?', id);
}

// Makes an account. guest: the signed in person, when they came through the gate with a name only.
export async function signUp(db, body, guest, now) {
  const name = cleanName(body.name), email = cleanEmail(body.email), { password } = body;
  if (typeof password !== 'string' || password.length < 8) throw fail(400, 'The password needs 8 letters or more.');
  if (password.length > 200) throw fail(400, 'That password is too long.');
  const hash = await hashPassword(password);
  db.tx(() => {
    if (userByEmail(db, email)) throw fail(409, 'This email already has an account. Sign in.');
    const id = guest && db.get('SELECT id FROM users WHERE id = ? AND email IS NULL', guest.id)?.id;
    if (id) db.run('UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?', name, email, hash, id);
    else db.run('INSERT INTO users (name, email, password, created_at) VALUES (?, ?, ?, ?)', name, email, hash, now);
  });
}

// The same answer for a wrong password and an unknown email, so nobody can find out who has an account.
export async function checkLogin(db, body, now) {
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 200);
  if (!limit(`login:${email}`, 10, 15 * MINUTE, now)) throw fail(429, 'Too many tries. Wait 15 minutes.');
  const user = userByEmail(db, email);
  if (!(await passwordOk(body.password, user?.password))) throw fail(401, 'The email or the password is not right.');
  return user;
}

// The number is only for the organiser to call. It never opens an account.
export function savePhone(db, user, input) {
  const phone = cleanPhone(input), other = db.get('SELECT id, email FROM users WHERE phone = ? AND id != ?', phone, user.id);
  if (other?.email) throw fail(409, 'Another account uses this number. Write a different one.');
  if (other) db.run('UPDATE users SET phone = NULL WHERE id = ?', other.id);
  db.run('UPDATE users SET phone = ? WHERE id = ?', phone, user.id);
}

export function signIn(db, req, res, user, now) {
  const token = randomBytes(32).toString('base64url');
  db.run('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)', sha(token), user.id, now + SESSION);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: SESSION, path: '/' });
}
const tokenOf = req => /(?:^|;\s*)saaf=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
export function whoIs(db, req, now) {
  const token = tokenOf(req);
  return (token && db.get('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires > ?', sha(token), now)) || null;
}
export function signOut(db, req, res) {
  const token = tokenOf(req);
  if (token) db.run('DELETE FROM sessions WHERE token_hash = ?', sha(token));
  res.clearCookie(COOKIE, { path: '/' });
}

export function describe(db, user) {
  if (!user) return { user: null, orgs: [] };
  const orgs = db.all(`SELECT o.slug, o.name, m.role, (SELECT COUNT(*) FROM events e WHERE e.org_id = o.id AND e.status = 'waiting' AND e.hauler_name != '' AND e.permission_ok = 1) AS waiting
    FROM members m JOIN orgs o ON o.id = m.org_id WHERE m.user_id = ? ORDER BY m.role = 'admin' DESC, o.id`, user.id);
  return { user: { name: user.name, first: firstName(user.name), guest: !user.email, hasPhone: !!user.phone }, orgs: orgs.map(o => ({ ...o, waiting: o.role === 'admin' ? o.waiting : 0 })) };
}
