import { useEffect, useRef, useState } from 'react';

const HIDDEN = { x: -300, y: -300, on: 0 };

// Lays a dirty picture over a clean one, and rubs it away where the pointer goes.
// Counts how much of the garbage band is gone on a 24 x 15 grid. At 80 percent the rest goes by itself.
export function useWipe(dirtyImage) {
  const box = useRef(null), canvas = useRef(null);
  const m = useRef({ rubbed: new Set(), last: null, touched: false, done: false, ctx: null }).current;
  const [percent, setPercent] = useState(0);
  const [done, setDone] = useState(false);
  const [glove, setGlove] = useState(HIDDEN);

  const finish = () => { m.touched = true; m.done = true; setDone(true); setPercent(100); setGlove(g => ({ ...g, on: 0 })); };

  const wipe = (x, y) => {
    const g = m.ctx;
    if (!g || m.done) return;
    const { width: W, height: H } = canvas.current;
    const [px, py] = m.last || [x, y], steps = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 22));
    g.globalCompositeOperation = 'destination-out';
    for (let i = 1; i <= steps; i++) {
      const X = px + (x - px) * i / steps, Y = py + (y - py) * i / steps;
      const r = g.createRadialGradient(X, Y, 26, X, Y, 104);
      r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.6, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r;
      g.fillRect(X - 110, Y - 110, 220, 220);
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) {
        const col = Math.floor((X + u * 50) / W * 24), row = Math.floor((Y + v * 50) / H * 15);
        if (col >= 0 && col < 24 && row >= 7 && row < 13) m.rubbed.add(`${col}_${row}`);
      }
    }
    m.last = [x, y];
    const now = Math.min(100, Math.round(m.rubbed.size / 144 * 100));
    setPercent(now);
    if (now >= 80) finish();
  };

  useEffect(() => {
    const image = new Image();
    let frame;
    const paint = () => {
      const c = canvas.current, W = box.current.clientWidth, H = box.current.clientHeight;
      if (m.done || !image.naturalWidth || (m.ctx && c.width === W && c.height === H)) return;
      c.width = W; c.height = H;
      const s = Math.max(W / image.naturalWidth, H / image.naturalHeight), w = image.naturalWidth * s, h = image.naturalHeight * s;
      m.ctx = c.getContext('2d');
      m.ctx.drawImage(image, (W - w) / 2, (H - h) * .7, w, h);
      m.rubbed.clear(); m.last = null;
      setPercent(0);
    };
    image.onload = paint;
    image.src = dirtyImage;
    const watch = new ResizeObserver(paint);
    watch.observe(box.current);

    // Show how it works, once, if nobody has touched it yet.
    const hint = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setTimeout(() => {
      const start = performance.now(), W = box.current.clientWidth, H = box.current.clientHeight;
      const step = t => {
        if (m.touched || !m.ctx) return;
        const k = Math.max(0, (t - start) / 1900);
        if (k > 1) { m.last = null; setGlove(HIDDEN); return; }
        const x = W * (.16 + .42 * k), y = H * (.66 + .075 * Math.sin(k * 12));
        wipe(x, y);
        setGlove({ x, y, on: 1 });
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, 1500);
    return () => { clearTimeout(hint); cancelAnimationFrame(frame); watch.disconnect(); image.onload = null; m.ctx = null; };
  }, [dirtyImage]);

  const move = e => {
    const r = box.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!m.touched) { m.touched = true; m.last = null; }
    wipe(x, y);
    setGlove({ x, y, on: m.done || y < 100 ? 0 : 1 });
  };
  const leave = () => { m.last = null; setGlove(g => ({ ...g, on: 0 })); };
  return { box, canvas, percent, done, glove, move, leave, finish };
}
