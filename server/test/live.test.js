// With demo mode off, the way it runs for real people.
process.env.DEMO = 'off';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const { createApp } = await import('../src/app.js');
const { openDb } = await import('../src/db.js');
const { seed } = await import('../src/seed.js');

test('the sample accounts are closed when demo mode is off, and real accounts work', async t => {
  const db = openDb(':memory:'); seed(db);
  const server = createApp(db, { webDist: '/nowhere' }).listen(0);
  t.after(() => { server.closeAllConnections(); server.close(); db.close(); });
  await new Promise(r => server.once('listening', r));
  const post = async (path, body) => (await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).status;
  assert.equal(await post('/auth/login', { email: 'sana.mirza@example.com', password: 'saafsaath' }), 401);
  assert.equal(await post('/auth/signup', { name: 'Ali', email: 'ali@test.pk', password: 'long enough' }), 200);
  assert.equal(await post('/auth/login', { email: 'ali@test.pk', password: 'long enough' }), 200);
});

test('an older database with sample people gets their emails, and nobody else changes', () => {
  const db = openDb(':memory:'); seed(db);
  db.run('UPDATE users SET email = NULL, password = NULL');
  db.run("INSERT INTO users (phone, name, created_at) VALUES ('+923119999999', 'Sana Mirza', 0)");
  assert.equal(seed(db), false);
  assert.equal(db.get("SELECT phone FROM users WHERE email = 'sana.mirza@example.com'").phone, '+923005550101');
  assert.equal(db.get("SELECT email FROM users WHERE phone = '+923119999999'").email, null);
  db.close();
});
