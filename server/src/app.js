import express from 'express';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join as path } from 'node:path';
import { DEMO, TRUST_PROXY, WEB_DIST } from './config.js';
import * as desk from './desk.js';
import { answer, cleanPlaces, join, openEvent, openEvents, placeOf, shape } from './events.js';
import { fail } from './fail.js';
import { brand, changeBrand, publicPage } from './foundation.js';
import { checkIn, screenState } from './gate.js';
import * as host from './host.js';
import { limit } from './limit.js';
import { listen } from './live.js';
import { addGuest, checkLogin, cleanPhone, describe, savePhone, signIn, signOut, signUp, whoIs } from './people.js';
import * as records from './records.js';
import * as work from './work.js';
import { gateOk, gateToken, makePass, readPass } from './tokens.js';

const HOUR = 36e5;
// The address of this computer on the Wi-Fi, so a phone can open a QR code made on localhost.
const wifi = () => {
  const all = Object.values(networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address);
  return all.find(a => a.startsWith('192.168.')) || all.find(a => a.startsWith('10.')) || all[0] || null;
};

export function createApp(db, { webDist = WEB_DIST, now = Date.now } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', TRUST_PROXY);
  app.use(express.json({ limit: '100kb' }));

  const api = express.Router();
  api.use((req, res, next) => { req.body ??= {}; req.user = whoIs(db, req, now()); res.set('Cache-Control', 'no-store'); next(); });
  const slowDown = (what, max) => (req, res, next) => (limit(`${what}:${req.ip}`, max, HOUR, now()) ? next() : next(fail(429, 'Too many tries. Wait a little.')));
  const signedIn = (req, res, next) => (req.user ? next() : next(fail(401, 'Sign in first.')));
  // The person who runs this event, or an admin of its foundation
  const staff = event => user => !!user && (event.organiser_id === user.id || !!db.get("SELECT 1 AS ok FROM members WHERE org_id = ? AND user_id = ? AND role = 'admin'", event.org_id, user.id));
  const staffOnly = (req, res, next) => {
    req.event = openEvent(db, req.params.id);
    next(staff(req.event)(req.user) ? undefined : fail(req.user ? 403 : 401, 'Only the organiser of this event can open this.'));
  };
  api.get('/health', (req, res) => res.json({ ok: true, seeded: db.get('SELECT COUNT(*) AS n FROM orgs').n > 0 }));

  // Sign in
  api.post('/auth/signup', slowDown('signup', 200), async (req, res) => { await signUp(db, req.body, req.user, now()); res.json({ ok: true }); });
  api.post('/auth/login', slowDown('login', 300), async (req, res) => {
    const user = await checkLogin(db, req.body, now());
    signIn(db, req, res, user, now());
    res.json(describe(db, user));
  });
  api.post('/auth/out', (req, res) => { signOut(db, req, res); res.json({ ok: true }); });
  api.get('/me', (req, res) => res.json(describe(db, req.user)));
  api.post('/asks', slowDown('ask', 20), (req, res) => {
    const org = String(req.body.org ?? '').trim().slice(0, 100);
    if (!org) throw fail(400, 'Write the name of your organisation.');
    const parts = Array.isArray(req.body.parts) ? req.body.parts.filter(p => ['checkin', 'events', 'trees', 'report'].includes(p)).join(', ') : '';
    db.run('INSERT INTO asks (org, phone, parts, at) VALUES (?, ?, ?, ?)', org, cleanPhone(req.body.phone), parts, now());
    res.json({ ok: true });
  });

  // Events
  api.get('/events', (req, res) => res.json({ events: openEvents(db, now(), req.query), clean: cleanPlaces(db, now()) }));
  api.get('/events/:id', (req, res) => {
    const event = openEvent(db, req.params.id);
    res.json({ event: { ...shape(event), over: event.ends_at <= now() }, clean: cleanPlaces(db, now()), mine: req.user && placeOf(db, event.id, req.user.id) });
  });
  api.post('/events/:id/join', signedIn, slowDown('join', 200), (req, res) => {
    const event = openEvent(db, req.params.id);
    const mine = db.tx(() => { if (!req.user.phone) savePhone(db, req.user, req.body.phone); return join(db, event, req.user.id, now()); });
    res.json({ mine, event: shape(openEvent(db, event.id)) });
  });
  api.post('/events/:id/answer', signedIn, (req, res) => {
    if (typeof req.body.coming !== 'boolean') throw fail(400, 'Say yes or no.');
    res.json({ mine: answer(db, openEvent(db, req.params.id), req.user.id, req.body.coming, now()) });
  });

  api.get('/orgs/:slug', (req, res) => res.json(publicPage(db, req.params.slug, now())));

  // The page behind the QR code on a tree
  const tree = (req, res) => res.json({ ...records.treePage(db, req.params.tag, now()), care: work.treeCare(db, req.params.tag, req.user, now()) });
  api.get('/trees/:tag', tree);
  api.post('/trees/:tag/check', signedIn, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb' }), (req, res) => { work.checkTree(db, req.params.tag, req.user, req.query.state, req.body, now()); tree(req, res); });
  api.get('/trees/:tag/photo', signedIn, (req, res) => { const { name, root } = work.treePhoto(db, req.params.tag, req.user); res.set({ 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-cache' }).sendFile(name, { root }); });
  api.post('/trees/:tag/water', slowDown('tree', 30), (req, res) => res.json(records.water(db, req.params.tag, now())));
  api.post('/trees/:tag/wrong', slowDown('tree', 30), (req, res) => res.json(records.reportTree(db, req.params.tag, now())));

  // The gate and the big screen
  api.get('/events/:id/gate', staffOnly, (req, res) => res.json({ ...gateToken(req.event.id, now()), wifi: DEMO ? wifi() : null }));
  api.get('/events/:id/live', staffOnly, (req, res) => {
    listen(req.event.id, req, res);
    res.write(`event: state\ndata: ${JSON.stringify(screenState(db, req.event))}\n\n`);
  });
  api.post('/events/:id/scan', (req, res) => {
    const event = openEvent(db, req.params.id);
    if (!gateOk(event.id, String(req.body.token ?? ''), now())) throw fail(410, 'This code is old. Scan the board again.');
    res.json({ pass: makePass(event.id, now()) });
  });
  api.post('/events/:id/checkin', (req, res) => {
    const event = openEvent(db, req.params.id);
    const inFront = readPass(req.body.pass, now()) === event.id;
    // Without a pass, only the organiser can add somebody, on the big screen: a person with no phone.
    if (!inFront) {
      if (!staff(event)(req.user)) throw fail(410, 'Your ten minutes are over. Scan the board again.');
      return res.json(checkIn(db, event, addGuest(db, req.body.name, now()), now()));
    }
    const user = req.user || addGuest(db, req.body.name, now());
    if (!req.user) signIn(db, req, res, user, now());
    res.json(checkIn(db, event, user, now()));
  });

  // The work, from the phone app. Only people who came through the gate.
  api.get('/events/:id/day', signedIn, (req, res) => res.json(work.day(db, openEvent(db, req.params.id), req.user)));
  api.post('/events/:id/bags', signedIn, (req, res) => res.json(work.addBag(db, openEvent(db, req.params.id), req.user, req.body.id, now())));
  api.post('/events/:id/photos', signedIn, (req, res, next) => { work.cameTo(db, openEvent(db, req.params.id), req.user); next(); }, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb' }), (req, res) =>
    res.json(work.addPhoto(db, openEvent(db, req.params.id), req.user, req.query.kind, req.body, now())));
  api.get('/events/:id/photos/:photo', signedIn, (req, res) => {
    const event = openEvent(db, req.params.id);
    if (!staff(event)(req.user)) work.cameTo(db, event, req.user);
    const { name, root } = work.photoFile(db, event, req.params.photo);
    res.set('X-Content-Type-Options', 'nosniff').sendFile(name, { root });
  });
  api.post('/events/:id/finish', signedIn, (req, res) => res.json(work.finish(db, openEvent(db, req.params.id), req.user, now())));
  api.get('/my', signedIn, (req, res) => res.json({ ...work.mine(db, req.user, now()), runs: host.runs(db, req.user), news: host.news(db, req.user), due: work.treesDue(db, req.user, now()), cert: host.certCode(db, req.user) }));

  // The organiser
  const mine = (req, res, next) => { req.event = host.owned(db, req.params.id, req.user); next(); };
  const day = (req, res) => res.json(host.run(db, host.owned(db, req.params.id, req.user)));
  api.post('/events', signedIn, (req, res) => res.json(host.start(db, req.user, req.body, now())));
  api.get('/run/:id', signedIn, day);
  api.put('/run/:id', signedIn, mine, (req, res) => res.json(host.change(db, req.event, req.body, now())));
  api.post('/run/:id/truck', signedIn, mine, (req, res) => { host.truck(db, req.event, req.body.here === true); day(req, res); });
  api.post('/run/:id/photo', signedIn, mine, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '6mb' }), (req, res) => { work.addTruckPhoto(db, req.event, req.user, req.body, now()); day(req, res); });
  api.put('/run/:id/weights', signedIn, mine, (req, res) => { host.weigh(db, req.event, req.body.weights); day(req, res); });
  api.post('/run/:id/close', signedIn, mine, (req, res) => { host.close(db, req.event, now()); day(req, res); });

  api.get('/certificates/:code', (req, res) => res.json(host.certificate(db, req.params.code)));
  api.get('/results', (req, res) => res.json(host.results(db, now())));
  api.get('/orgs', (req, res) => res.json(host.orgList(db)));
  api.get('/league', (req, res) => res.json(work.league(db, req.user)));

  // Dashboard: only an admin of the foundation, and only its own rows. A viewer can open the report, nothing else.
  const board = express.Router();
  board.use(signedIn, (req, res, next) => {
    const mine = db.all("SELECT o.*, m.role FROM members m JOIN orgs o ON o.id = m.org_id WHERE m.user_id = ? AND m.role IN ('admin', 'viewer') ORDER BY m.role, o.id", req.user.id)
      .filter(o => o.role === 'admin' || (req.method === 'GET' && req.path === '/report'));
    req.org = req.query.org ? mine.find(o => o.slug === req.query.org) : mine[0];
    next(req.org ? undefined : fail(403, 'This dashboard is for the people who run a foundation.'));
  });
  board.get('/today', (req, res) => res.json({ org: req.org.name, ...desk.today(db, req.org, now()) }));
  board.get('/events', (req, res) => res.json({ org: req.org.name, events: desk.deskEvents(db, req.org) }));
  board.post('/events/:id/approve', (req, res) => res.json({ event: desk.approve(db, req.org, req.params.id, now()) }));
  board.post('/events/:id/changes', (req, res) => res.json({ event: desk.askChange(db, req.org, req.params.id, req.body.note, now()) }));
  board.post('/trees/remind', (req, res) => res.json(desk.remindTrees(db, req.org, now())));
  board.get('/people', (req, res) => res.json(records.people(db, req.org)));
  board.post('/people/:id/leader', (req, res) => res.json({ person: records.makeLeader(db, req.org, req.params.id, now()) }));
  board.get('/trees', (req, res) => res.json(records.trees(db, req.org, now())));
  board.post('/trees/:tag/remind', (req, res) => res.json(records.remindOne(db, req.org, req.params.tag, now())));
  board.post('/trees/:tag/replant', (req, res) => res.json(records.replant(db, req.org, req.params.tag, now())));
  board.get('/report', (req, res) => res.json({ ...records.report(db, req.org, now()), only: req.org.role === 'viewer' }));
  board.get('/brand', (req, res) => res.json(brand(db, req.org, req.user.id, now())));
  board.patch('/brand', (req, res) => res.json(changeBrand(db, req.org, req.user.id, req.body)));
  api.use('/desk', board);

  api.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use('/api', api);

  // In production one address serves everything.
  if (existsSync(path(webDist, 'index.html'))) {
    app.use(express.static(webDist));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: webDist }));
  }

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    if (status === 500) console.error(err);
    const ours = err instanceof Error && 'extra' in err;
    res.status(status).json({ error: ours ? err.message : status >= 500 ? 'Something broke on our side.' : 'We could not read that.', ...(ours && err.extra) });
  });
  return app;
}
