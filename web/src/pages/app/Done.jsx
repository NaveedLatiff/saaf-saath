import { useEffect, useRef, useState } from 'react';
import { bigButton } from '../../ui.js';

export default function Done({ reveal, points, kg, bags, came = 4, before = '/img/t0.webp', after = '/img/t1.webp', onShare, onMap }) {
  const photo = useRef(null);
  const touched = useRef(false);
  const [at, setAt] = useState(reveal ? 96 : 52);
  // After the photo is taken, the clean half opens by itself until somebody touches it.
  useEffect(() => {
    if (!reveal) return;
    let frame;
    const start = performance.now() + 500;
    const step = t => { if (touched.current) return; const x = Math.max(0, Math.min(1, (t - start) / 1300)); setAt(96 - 48 * (1 - (1 - x) ** 3)); if (x < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reveal]);
  const drag = e => { touched.current = true; const r = photo.current.getBoundingClientRect(); setAt(Math.max(4, Math.min(96, (e.clientX - r.left) / r.width * 100))); };
  return (
    <>
      <div ref={photo} onPointerDown={e => drag(e)} onPointerMove={e => e.buttons && drag(e)} style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 'max(300px, calc(100% - 248px))', overflow: 'hidden', touchAction: 'none', cursor: 'ew-resize' }}>
        <img src={after} alt="The place after the cleanup" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 62%' }} />
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${100 - at}% 0 0)` }}>
          <img src={before} alt="The place before the cleanup" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 62%' }} />
        </div>
        <div style={{ position: 'absolute', left: `${at}%`, top: 0, bottom: 0, width: 4, marginLeft: -2, background: 'var(--brand)' }}>
          <span style={{ position: 'absolute', left: -26, top: 300, width: 56, height: 56, borderRadius: 28, background: 'var(--brand)', color: 'var(--on-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
              <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
            </svg>
          </span>
        </div>
        <div style={{ position: 'absolute', inset: 0, background: '#FFFFFF', opacity: 0, animation: 'flash .6s ease-out', pointerEvents: 'none' }} />
      </div>
      <input type="range" min="0" max="100" value={at} onChange={e => { touched.current = true; setAt(+e.target.value); }} aria-label="Before and after" style={{ position: 'absolute', left: 22, top: 20, width: 1, height: 1, opacity: 0 }} />
      <main className="up" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '24px 22px', background: '#0E2A21', borderRadius: '30px 30px 0 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="n" style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <b style={{ fontSize: 72, lineHeight: '62px', fontWeight: 700, letterSpacing: '-0.035em', color: 'var(--brand)' }}>+{points}</b>
          <span style={{ fontSize: 19, lineHeight: '25px' }}>
            points. {kg ? `${kg} kg` : `${bags} ${bags === 1 ? 'bag' : 'bags'}`}
            <br />
            gone on the truck.
          </span>
        </div>
        <div>
          <div style={{ display: 'flex', gap: 6 }} role="img" aria-label={`${Math.min(5, came)} of 5 events to team leader`}>
            {[1, 2, 3, 4, 5].map(n => <span key={n} style={{ flex: 1, height: 14, borderRadius: 7, background: n <= came ? 'var(--brand)' : '#365449', animation: n === came ? 'pop .7s .5s backwards' : 'none' }} />)}
          </div>
          <p style={{ marginTop: 9, fontWeight: 600 }}>{came >= 5 ? 'You are ready to lead a team' : came === 4 ? 'One more event and you lead a team' : `${5 - came} more events and you lead a team`}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr', gap: 10 }}>
          <button type="button" onClick={onShare} aria-label="Share on WhatsApp status" style={{ border: 0, borderRadius: 20, background: '#24463A', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
              <path d="M12 15V4M8 7.5L12 4l4 3.5M5 12v7h14v-7" />
            </svg>
          </button>
          <button type="button" onClick={onMap} style={bigButton}>Open my dashboard</button>
        </div>
      </main>
    </>
  );
}
