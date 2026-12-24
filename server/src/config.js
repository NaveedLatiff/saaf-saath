import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Always relative to the repo root, so it does not matter where a command is started from.
export const ROOT = resolve(import.meta.dirname, '../..');
if (existsSync(resolve(ROOT, '.env'))) process.loadEnvFile(resolve(ROOT, '.env'));
export const PORT = Number(process.env.PORT || 4000);
// Demo mode opens the sample accounts. npm run dev and npm run demo turn it on, npm start does not. .env wins.
export const DEMO = process.env.DEMO ? process.env.DEMO === 'on' : process.argv.includes('--demo');
export const SAMPLE_PASSWORD = 'saafsaath';
export const LOCAL_ONLY = process.argv.includes('--local');
export const TRUST_PROXY = Number(process.env.TRUST_PROXY || 0);
export const SECRET = process.env.SECRET || randomBytes(32).toString('hex');
export const DATA_DIR = resolve(ROOT, process.env.DATA_DIR || 'data');
export const WEB_DIST = resolve(ROOT, 'web/dist');

export const TEAM_SIZE = 10;
export const BAG_GOAL = 12; // for one team
export const QR_SECONDS = 15;
export const NEAR_METRES = 300;

// What a person earns. No cash, and nothing per bag, so nobody drags garbage around for points.
export const POINTS = { arrived: 50, stayed: 50, lead: 40, tree30: 50, tree90: 100, tree180: 200, tree365: 300 };
export const TREE_DAYS = [30, 90, 180, 365];
export const levelOf = events => (events >= 10 ? 'Organiser' : events >= 5 ? 'Leader' : events >= 3 ? 'Saathi' : 'New');
