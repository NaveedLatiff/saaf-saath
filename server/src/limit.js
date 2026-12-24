// Counts tries in memory. Good for one server; a second server would need a shared count.
const seen = new Map();
export function limit(key, max, windowMs, now) {
  if (seen.size > 20000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
  const row = seen.get(key);
  if (!row || row.until <= now) { seen.set(key, { n: 1, until: now + windowMs }); return true; }
  return ++row.n <= max;
}
