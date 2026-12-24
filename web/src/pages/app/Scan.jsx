import { useEffect, useState } from 'react';
import { bigButton } from '../../ui.js';

export default function Scan({ onFound, onBack, onHelp }) {
  const [found, setFound] = useState(false);
  useEffect(() => {
    if (!found) return;
    const t = setTimeout(onFound, 900);
    return () => clearTimeout(t);
  }, [found]);
  const press = () => setFound(true);
  return (
    <>
      <div style={{ position: 'absolute', inset: 0 }}>
        <img src="/img/q1.webp" alt="A yellow Saaf Saath board with a QR code standing on the pavement" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 50%' }} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 240, background: 'linear-gradient(180deg, rgba(8,28,21,.88), rgba(8,28,21,0))' }} />
      <div style={{ position: 'absolute', left: 20, top: 20 }}>
        <button type="button" onClick={onBack} aria-label="Back" style={{ width: 50, height: 50, border: 0, borderRadius: 25, background: 'rgba(14,42,33,.72)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      </div>
      <h1 className="up" style={{ position: 'absolute', left: 22, right: 40, top: 84, fontSize: 40, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.025em', textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>{found ? 'Got it' : 'Point at the yellow board'}</h1>
      <div aria-hidden="true" style={{ position: 'absolute', ...(found ? { left: 122, top: 382, width: 136, height: 136 } : { left: 55, top: 305, width: 270, height: 270 }), transition: 'all .6s cubic-bezier(.3,1.3,.4,1)' }}>
        <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <path d="M2 24V10a8 8 0 0 1 8-8h14M76 2h14a8 8 0 0 1 8 8v14M98 76v14a8 8 0 0 1-8 8H76M24 98H10a8 8 0 0 1-8-8V76" fill="none" stroke={found ? '#5BE38F' : '#FFFFFF'} strokeWidth="5" strokeLinecap="round" />
        </svg>
        {!found && (
          <span style={{ position: 'absolute', left: '6%', right: '6%', top: '48%', height: 3, borderRadius: 2, background: 'var(--brand)', animation: 'sweep 2.2s ease-in-out infinite' }} />
        )}
      </div>
      <div style={{ position: 'absolute', left: 22, right: 22, bottom: 18 }}>
        <button type="button" onClick={press} style={bigButton}>Scan the board</button>
        <button type="button" onClick={onHelp} style={{ width: '100%', minHeight: 48, margin: '8px 0 -14px', border: 0, background: 'none', color: '#0E2A21', fontSize: 18, fontWeight: 600 }}>I cannot scan it</button>
      </div>
    </>
  );
}
