import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

export const PORT = Number(process.env.PORT || 4000);
export const DEMO = process.env.DEMO === 'on';
export const SECRET = process.env.SECRET || randomBytes(32).toString('hex');
export const DATA_DIR = resolve(process.env.DATA_DIR || './data');

export const TEAM_SIZE = 10;
export const QR_SECONDS = 15;
export const NEAR_METRES = 300;

// What a person earns. No cash, and nothing per bag, so nobody drags garbage around for points.
export const POINTS = { arrived: 50, stayed: 50, lead: 40, tree30: 50, tree90: 100, tree180: 200, tree365: 300 };
export const TREE_DAYS = [30, 90, 180, 365];
export const levelOf = events => (events >= 10 ? 'Organiser' : events >= 5 ? 'Leader' : events >= 3 ? 'Saathi' : 'New');
