const Icon = ({ size = 25, children }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>{children}</svg>;
const ITEMS = [
  ['map', 'Map', <><path d="M12 21c5-6 7-8.500 7-12a7 7 0 0 0-14 0c0 3.500 2 6 7 12z" /><circle cx="12" cy="9" r="2.500" /></>],
  ['league', 'League', <path d="M6 21V4h12l-3 4.500 3 4.500H6" />],
  ['scan', 'Scan to check in', <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4M7.500 12h9" />],
  ['tree', 'My tree', <path d="M12 21v-9M12 15l-3.500-3M12 13l3-2.500M12 3.500c4 0 6.500 2.700 6.500 6S16 15 12 15s-6.500-2.200-6.500-5.500S8 3.500 12 3.500z" />],
  ['me', 'Me', <><circle cx="12" cy="8.500" r="4" /><path d="M4.500 20.500c1-4 4-6 7.500-6s6.500 2 7.500 6" /></>],
];

// The bar at the bottom of the phone app. on: the open screen. onGo gets the id of the one pressed.
export default function AppNav({ on, onGo }) {
  return (
    <nav aria-label="Main" style={{ position: 'absolute', zIndex: 4, left: 0, right: 0, bottom: 0, height: 88, padding: '0 8px 10px', background: '#0E2A21', display: 'grid', gridTemplateColumns: '1fr 1fr 88px 1fr 1fr', alignItems: 'center' }}>
      {ITEMS.map(([id, name, icon]) => (id === 'scan' ? (
        <button key={id} type="button" onClick={() => onGo?.(id)} aria-label={name} style={{ width: 76, height: 76, margin: '-26px auto 0', border: '6px solid #0E2A21', borderRadius: 38, background: 'var(--brand)', color: 'var(--on-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon size={30}>{icon}</Icon></button>
      ) : (
        <button key={id} type="button" onClick={() => onGo?.(id)} aria-current={id === on ? 'page' : undefined} style={{ height: 66, padding: 0, border: 0, background: 'none', color: id === on ? 'var(--nav-on)' : 'var(--nav-off)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, fontSize: 15, lineHeight: '18px', fontWeight: 600 }}><Icon>{icon}</Icon>{name}</button>
      )))}
    </nav>
  );
}
