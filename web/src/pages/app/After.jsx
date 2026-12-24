import { useEffect, useState } from 'react';

export default function After({ onShoot, before = '/img/t0.webp' }) {
  // The faint before photo slides into place: 0 off, 1 moving, 2 matched.
  const [step, setStep] = useState(0);
  useEffect(() => {
    const a = setTimeout(() => setStep(1), 350), b = setTimeout(() => setStep(2), 2300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const shutter = step < 2 ? 'rgba(255,255,255,.45)' : '#FFFFFF';
  return (
    <>
      <img src={before} alt="" draggable="false" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: step < 2 ? .42 : .16, transform: step ? 'none' : 'translate(38px, -26px)', transition: 'transform 1.9s cubic-bezier(.4,0,.2,1), opacity .6s' }} />
      <div style={{ position: 'absolute', inset: 0, border: `7px solid ${step > 1 ? '#5BE38F' : 'rgba(255,255,255,0)'}`, transition: 'border-color .3s', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', left: 7, right: 7, top: 7, height: 230, background: 'linear-gradient(180deg, rgba(8,28,21,.88), rgba(8,28,21,0))' }} />
      <h1 style={{ position: 'absolute', left: 22, right: 30, top: 30, fontSize: 44, lineHeight: '42px', fontWeight: 700, letterSpacing: '-0.035em', textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>After</h1>
      <p role="status" style={{ position: 'absolute', left: 22, right: 40, top: 80, fontSize: 19, lineHeight: '26px', textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>{step > 1 ? 'Matched. Take it.' : 'Line up the wall with your before photo.'}</p>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 190, background: 'linear-gradient(0deg, rgba(8,28,21,.92), rgba(8,28,21,0))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <button type="button" onClick={onShoot} aria-label="Take the after photo" style={{ width: 88, height: 88, marginTop: 40, padding: 7, border: `5px solid ${shutter}`, borderRadius: 44, background: 'none' }}>
          <span style={{ display: 'block', width: '100%', height: '100%', borderRadius: 40, background: shutter }} />
        </button>
      </div>
    </>
  );
}
