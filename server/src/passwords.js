import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { DEMO, SAMPLE_PASSWORD } from './config.js';

const derive = promisify(scrypt);
// Stored for the sample people instead of a hash. It opens nothing when demo mode is off.
export const SAMPLE = 'sample';

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt, 32)).toString('hex')}`;
}

const NOBODY = `${'0'.repeat(32)}:${'0'.repeat(64)}`;
// Does the same work when there is no account, so the time it takes says nothing.
export async function passwordOk(password, stored) {
  if (typeof password !== 'string' || password.length > 200) return false;
  if (stored === SAMPLE) return DEMO && password === SAMPLE_PASSWORD;
  const [salt, key] = (stored || NOBODY).split(':').map(h => Buffer.from(h, 'hex'));
  return timingSafeEqual(await derive(password, salt, 32), key) && !!stored;
}
