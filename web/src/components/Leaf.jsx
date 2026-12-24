// The mark of Saaf Saath. It keeps its yellow when a foundation picks another colour.
export default function Leaf({ size = 30, vein = '#FFFFFF', fill = '#FFCE1B' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <path d="M4 21C4 10 13 4 28 4c0 15-7 24-17 24-4.500 0-7-2.700-7-7z" fill={fill} />
      <path d="M3 30C8 21 14 15 21 11" stroke={vein} strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
