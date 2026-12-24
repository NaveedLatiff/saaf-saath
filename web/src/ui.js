// Looks and words that repeat across the design.
export const yellowLink = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 62, padding: '0 30px', borderRadius: 10, background: 'var(--brand)', color: 'var(--on-brand)', fontSize: 21, lineHeight: '26px', fontWeight: 700, letterSpacing: '-0.015em', textDecoration: 'none' };
export const bigButton = { width: '100%', minHeight: 64, padding: '4px 24px 2px', border: 0, borderRadius: 10, background: 'var(--brand)', color: 'var(--on-brand)', fontSize: 22, lineHeight: '26px', fontWeight: 700, letterSpacing: '-0.015em' };
export const softButton = { minHeight: 60, padding: '0 26px', border: 0, borderRadius: 10, background: '#E3EBE6', color: '#0E2A21', fontSize: 20, lineHeight: '25px', fontWeight: 700, letterSpacing: '-0.015em' };
export const yellowButton = { ...softButton, background: '#FFCE1B' };

export const number = n => Math.round(n).toLocaleString('en-US');
export const photo = e => `/img/${e.image}.webp`;
export const ALT = { Clean: 'Garbage bags heaped along a wall', Plant: 'A neem sapling in a green guard', Sort: 'Bottles and boxes in sorted piles' };
export const placesLeft = e => (e.kind === 'Plant' ? `${e.left} ${e.left === 1 ? 'tree needs' : 'trees need'} a home` : `${e.left} ${e.left === 1 ? 'place' : 'places'} left`);
export const pinOf = e => ({ id: e.id, name: e.name, x: e.mapX, y: e.mapY, n: e.coming, of: e.capacity, img: photo(e), pos: e.imagePos });
export const cleanSpots = places => places.map(([x, y]) => [x, y, .05]);
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const count = n => WORDS[n] || String(n);
