import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// The picture is a view at an angle. This matrix turns a map point (x, y) into a place on the picture, 0 to 1.
const M = [0.000581394131375968, -0.00014816022409714483, 0.22284681985830967, -1.0707355646766253e-05, 0.0004158024977950914, 0.2783691822468375, 8.396066709227457e-06, -0.00032604717321896775, 1];
const toPicture = (x, y) => { const d = M[6] * x + M[7] * y + M[8]; return [(M[0] * x + M[1] * y + M[2]) / d, (M[3] * x + M[4] * y + M[5]) / d]; };
const toMap = (u, v) => {
  const a = M[0] - u * M[6], b = M[1] - u * M[7], e = u * M[8] - M[2], d = M[3] - v * M[6], f = M[4] - v * M[7], g = v * M[8] - M[5], z = a * f - b * d;
  return [(e * f - b * g) / z, (a * g - e * d) / z];
};
const NONE = [];

// Demo map: a rendered picture of the city. A real map can replace this file and keep the same props.
//   clean: [[x, y, size]] places with their colour back. pins: [{ id, name, x, y, n, of, img, pos }]
//   fx, fy: the point to look at. ax, ay: where on the screen that point sits. me: [x, y]
export default function City({ clean = NONE, pins = NONE, sel, onPick, onSpot, me, fx = 440, fy = 420, zoom = 1, ax = .5, ay = .5 }) {
  const root = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [grow, setGrow] = useState(1);
  const count = useRef(clean.length);

  useLayoutEffect(() => {
    const el = root.current;
    const measure = () => setSize(s => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // The newest clean place spreads out from its middle.
  useEffect(() => {
    const more = clean.length > count.current;
    count.current = clean.length;
    if (!more || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setGrow(1); return; }
    let frame;
    const start = performance.now() + 500;
    const step = t => { const x = Math.max(0, Math.min(1, (t - start) / 1700)); setGrow(1 - (1 - x) ** 3); if (x < 1) frame = requestAnimationFrame(step); };
    setGrow(0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [clean.length]);

  const W = Math.max(size.w * 1.02, size.h * 1.36, zoom * 1400), H = W * .75;
  const focus = toPicture(fx, fy);
  const L = Math.min(0, Math.max(size.w - W, size.w * ax - focus[0] * W));
  const T = Math.min(0, Math.max(size.h - H, size.h * ay - focus[1] * H));
  const mask = clean.length ? clean.map((c, i) => {
    const [x, y] = toPicture(c[0], c[1]), r = c[2] * (i === clean.length - 1 ? grow : 1) * 100;
    return `radial-gradient(ellipse ${r.toFixed(2)}% ${(r * .88).toFixed(2)}% at ${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%, #000 62%, transparent 100%)`;
  }).join(', ') : 'linear-gradient(transparent, transparent)';
  const here = me && toPicture(me[0], me[1]).map(n => n * 100), there = focus.map(n => n * 100);
  const walk = here && `M${here[0]} ${here[1]}L${here[0] * .6 + there[0] * .4} ${here[1] * .4 + there[1] * .6}L${there[0]} ${there[1]}`;
  const tap = e => { const r = e.currentTarget.getBoundingClientRect(); onSpot(...toMap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); };
  const shown = pins.map(p => { const [x, y] = toPicture(p.x, p.y), on = p.id === sel; return { ...p, on, l: `${x * 100}%`, t: `${y * 100}%`, z: on ? 9 : 5, s: on ? 78 : 46, dash: `${Math.round(p.n / p.of * 100)} 100` }; });

  return (
    <div ref={root} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#8C8576' }}>
      <div style={{ position: 'absolute', left: L, top: T, width: W, height: H, opacity: size.w ? 1 : 0, transition: 'left .9s cubic-bezier(.3,.8,.2,1), top .9s cubic-bezier(.3,.8,.2,1)' }} onClick={onSpot && tap}>
        <img src="/img/city.webp" alt="Karachi from above, grey with dust where nobody has cleaned yet" draggable="false" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', filter: 'saturate(.2) sepia(.42) brightness(.76)' }} />
        <img src="/img/city.webp" alt="" draggable="false" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', filter: 'saturate(1.7) brightness(1.12)', WebkitMaskImage: mask, maskImage: mask }} />
        {here && (
        <>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}>
            <path d={walk} fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 14" vectorEffect="non-scaling-stroke" />
          </svg>
          <span style={{ position: 'absolute', left: `${here[0]}%`, top: `${here[1]}%`, width: 26, height: 26, margin: '-13px 0 0 -13px', borderRadius: 13, border: '5px solid #FFFFFF', background: '#1E6FE0' }} />
        </>
        )}
        {shown.map(p => (
          <button key={p.id} type="button" onClick={() => onPick?.(p.id)} aria-label={p.name} style={{ position: 'absolute', left: p.l, top: p.t, zIndex: p.z, width: p.s, height: p.s, padding: 0, border: 0, background: 'none', transform: 'translate(-50%, -50%)', transition: 'width .5s cubic-bezier(.3,1.4,.4,1), height .5s cubic-bezier(.3,1.4,.4,1)' }}>
            {p.on && (
              <span style={{ position: 'absolute', left: '50%', top: '50%', width: 78, height: 78, borderRadius: '50%', border: '3px solid #FFCE1B', animation: 'ring 2.4s ease-out infinite', transform: 'translate(-50%, -50%)', opacity: 0 }} />
            )}
            <span style={{ position: 'absolute', left: '9%', top: '9%', right: '9%', bottom: '9%', borderRadius: '50%', overflow: 'hidden', background: '#333' }}>
              <img src={p.img} alt="" draggable="false" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: p.pos, display: 'block' }} />
            </span>
            <svg viewBox="0 0 40 40" aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
              <circle cx="20" cy="20" r="18.2" fill="none" stroke="#0E2A21" strokeWidth="3.4" />
              <circle cx="20" cy="20" r="18.2" fill="none" stroke="#FFCE1B" strokeWidth="3.4" pathLength="100" strokeDasharray={p.dash} strokeLinecap="round" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
