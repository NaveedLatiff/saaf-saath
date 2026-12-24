import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { SECRET, QR_SECONDS } from './config.js';

export const sha = s => createHash('sha256').update(s).digest('hex');
const mac = s => createHmac('sha256', SECRET).update(s).digest('base64url');
export const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// The code at the gate changes every 15 seconds. The last one still works, for slow phones.
const slot = now => Math.floor(now / 1000 / QR_SECONDS);
const gate = (eventId, n) => mac(`gate:${eventId}:${n}`).slice(0, 14);
export const gateToken = (eventId, now = Date.now()) => ({ token: gate(eventId, slot(now)), left: QR_SECONDS - Math.floor((now / 1000) % QR_SECONDS) });
export const gateOk = (eventId, token, now = Date.now()) => [0, 1].some(d => same(token, gate(eventId, slot(now) - d)));

// After a good scan the phone holds a pass for ten minutes, so there is time to type a name.
export const makePass = (eventId, now = Date.now()) => { const body = `${eventId}.${now + 10 * 60e3}`; return `${body}.${mac('pass:' + body)}`; };
export function readPass(pass, now = Date.now()) {
  const [id, until, sig] = String(pass || '').split('.');
  return sig && same(sig, mac(`pass:${id}.${until}`)) && Number(until) > now ? Number(id) : null;
}
