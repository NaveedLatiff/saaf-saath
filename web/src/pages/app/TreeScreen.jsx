import { useState } from 'react';
import { bigButton } from '../../ui.js';

// Your tree. The slider shows what it becomes if somebody keeps watering it.
export default function TreeScreen({ home, days, nextText, onPhoto }) {
  const [years, setYears] = useState(12); // 0 to 100 on the slider
  const later = ((years - 14) / 21).toFixed(1).replace('.0', '');
  const age = years < 25 ? `${days} days old` : `${later} ${later === '1' ? 'year' : 'years'} old`;
  const text = years < 25 ? `${home} waters it. ${nextText}` : years < 75 ? 'If you keep watering it, this is where it is going.' : 'Shade for the whole wall, and for the girls at the gate.';
  return (
    <>
      <div style={{ position: 'absolute', inset: 0 }}>
        <div style={{ position: 'absolute', inset: 0 }}>
          <img src="/img/t2.webp" alt="A neem sapling in a green guard in front of the painted wall" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '38% 50%' }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, opacity: Math.max(0, Math.min(1, (years - 25) / 60)) }}>
          <img src="/img/t3.webp" alt="The same neem grown tall and shading the pavement" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '38% 50%' }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 260, background: 'linear-gradient(180deg, rgba(8,28,21,.86), rgba(8,28,21,0))', pointerEvents: 'none' }} />
      <h1 className="up" style={{ position: 'absolute', left: 22, right: 40, top: 28, fontSize: 44, lineHeight: '42px', fontWeight: 700, letterSpacing: '-0.035em', textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>
        Your neem is
        <br />
        {age}
      </h1>
      <main style={{ position: 'absolute', left: 0, right: 0, bottom: 96, padding: '70px 22px 6px', background: 'linear-gradient(0deg, rgba(8,28,21,.94) 60%, rgba(8,28,21,0))' }}>
        <p style={{ fontSize: 19, lineHeight: '26px' }}>{text}</p>
        <input className="yr" type="range" min="0" max="100" value={years} onChange={e => setYears(+e.target.value)} aria-label="Age of the tree" />
        {years < 25 && onPhoto && (
          <button type="button" onClick={onPhoto} style={bigButton}>Take its photo</button>
        )}
      </main>
    </>
  );
}
