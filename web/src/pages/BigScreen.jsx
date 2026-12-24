import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import Leaf from '../components/Leaf.jsx';
import Notice from '../components/Notice.jsx';
import { brandVars } from '../brand.js';
import { ALT, photo } from '../ui.js';
import { useDesk } from '../useDesk.js';
import { useGateCode } from '../useGateCode.js';

// The clean street shows through in six patches as people arrive.
const PATCHES = [[52, 62], [64, 58], [40, 60], [76, 60], [88, 62], [28, 62]];
const cleanMask = k => PATCHES.map(([x, y], i) => {
  const r = Math.max(0, Math.min(1, k * 6 - i * .8));
  return `radial-gradient(ellipse ${(r * 24).toFixed(1)}% ${(r * 40).toFixed(1)}% at ${x}% ${y}%, #000 45%, transparent 100%)`;
}).join(', ');

// Drawn for 1440 x 860. Any projector shows the same picture, larger or smaller.
const measure = () => {
  const w = window.innerWidth, h = window.innerHeight, scale = w < h ? w / 810 : Math.min(w / 1440, h / 860);
  return { scale, w: w / scale, h: h / scale };
};

export default function BigScreen() {
  const { id } = useParams();
  const { data, error } = useDesk(`/events/${id}`);
  const gate = useGateCode(id);
  const [state, setState] = useState(null);
  const [hero, setHero] = useState(null);
  const [view, setView] = useState(measure);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const queue = useRef([]);

  useEffect(() => {
    const fit = () => setView(measure());
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    let timer, key = 0;
    // Each name gets its moment. When many come at once, they go faster.
    const show = () => {
      const next = queue.current.shift();
      setHero(next ? { ...next, key: ++key } : null);
      timer = next ? setTimeout(show, queue.current.length > 2 ? 900 : 1900) : null;
    };
    const live = new EventSource(`/api/events/${id}/live`);
    live.addEventListener('state', e => setState(JSON.parse(e.data)));
    live.addEventListener('arrived', e => {
      const person = JSON.parse(e.data);
      setState(person);
      queue.current.push(person);
      if (!timer) show();
    });
    return () => { live.close(); clearTimeout(timer); queue.current = []; };
  }, [id]);

  if (error || gate.error) return <Notice error={error || gate.error} dark />;
  if (!data || !state) return <Notice dark />;
  const { event } = data, { here } = state;
  const add = async e => {
    e.preventDefault();
    if (!name.trim()) return;
    try { await api(`/events/${id}/checkin`, { method: 'POST', body: { name } }); setName(''); } catch (e2) { setErr(e2.message); }
  };

  return (
    <div style={{ ...brandVars(event.org.colour), position: 'relative', width: view.w, height: view.h, zoom: view.scale, overflow: 'hidden', background: '#0E2A21', color: '#FFFFFF', fontSize: 21, lineHeight: '29px' }}>
      <img src={photo(event)} alt={ALT[event.kind]} draggable="false" style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 60%' }} />
      <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: cleanMask(here / event.capacity), maskImage: cleanMask(here / event.capacity) }}>
        <img src="/img/w1.webp" alt="" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 60%' }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(8,28,21,.94), rgba(8,28,21,.62) 44%, rgba(8,28,21,.10) 70%)' }} />
      <header style={{ position: 'absolute', left: 44, right: 44, top: 30, display: 'flex', alignItems: 'center', gap: 12, fontSize: 26, fontWeight: 700, letterSpacing: '-0.015em' }}>
        <Leaf size={32} />
        <Link to="/" style={{ flex: 1, color: '#FFFFFF', textDecoration: 'none' }}>{event.org.app}</Link>
        <span style={{ fontWeight: 600, textShadow: '0 2px 16px rgba(8,28,21,.9)' }}>{event.name}, {event.place}</span>
      </header>
      <div className="n" role="status" style={{ position: 'absolute', left: 24, top: 84, display: 'flex', alignItems: 'flex-end', gap: 40 }}>
        <b style={{ fontSize: 400, lineHeight: '372px', fontWeight: 700, letterSpacing: '-0.035em' }}>{here}</b>
        <span style={{ paddingBottom: 36, fontSize: 38, lineHeight: '42px', fontWeight: 600, letterSpacing: '-0.015em' }}>
          of {event.capacity} people
          <br />
          are here
        </span>
      </div>
      <div className="n" style={{ position: 'absolute', left: 44, top: 486, width: 720, display: 'grid', gridTemplateColumns: `repeat(${Math.max(6, state.teams.length)}, minmax(0, 1fr))`, gap: 10 }}>
        {state.teams.map((n, i) => (
          <div key={i} style={{ height: 128, padding: '14px 16px', borderRadius: 10, background: i + 1 === state.last ? 'var(--brand)' : 'rgba(255,255,255,.14)', color: i + 1 === state.last ? 'var(--on-brand)' : '#FFFFFF', transition: 'background-color .4s' }}>
            <span style={{ fontSize: 18, lineHeight: '22px', fontWeight: 600 }}>Team {i + 1}</span>
            <b style={{ display: 'block', marginTop: 12, fontSize: 54, lineHeight: '50px', letterSpacing: '-0.035em' }}>{n}</b>
          </div>
        ))}
      </div>
      <form onSubmit={add} style={{ position: 'absolute', left: 44, bottom: 44, width: 720, display: 'grid', gridTemplateColumns: '1fr auto', gap: 10 }}>
        <label style={{ position: 'relative' }}>
          <span style={{ position: 'absolute', left: 22, top: 10, fontSize: 15, lineHeight: '20px', color: '#4B6157' }}><span style={{ color: err ? '#A32A16' : undefined }}>{err || 'Scan the board, or type your name'}</span></span>
          <input value={name} onChange={e => { setName(e.target.value); setErr(''); }} maxLength="16" style={{ width: '100%', height: 82, padding: '26px 22px 0', border: 0, borderRadius: 14, background: '#FFFFFF', fontSize: 27, fontWeight: 600 }} />
        </label>
        <button type="submit" style={{ minWidth: 190, border: 0, borderRadius: 14, background: 'var(--brand)', color: 'var(--on-brand)', fontSize: 25, fontWeight: 700, letterSpacing: '-0.015em' }}>I am here</button>
      </form>
      {gate.svg && (
        <aside aria-label="Scan to check in" style={{ position: 'absolute', right: 44, top: 96, width: 300, padding: '22px 24px 18px', borderRadius: 14, background: 'var(--brand)', color: 'var(--on-brand)', textAlign: 'center' }}>
          <b style={{ display: 'block', fontSize: 40, lineHeight: '38px', letterSpacing: '-0.035em' }}>Scan to<br />check in</b>
          {/* On a computer without a camera, the picture opens the same page. The server still checks the code. */}
          <a href={`/gate/${id}${new URL(gate.url).search}`} target="_blank" rel="noreferrer" aria-label="Open the check in page" style={{ display: 'block', marginTop: 14, padding: 14, borderRadius: 10, background: '#FFFFFF' }} dangerouslySetInnerHTML={{ __html: gate.svg }} />
          <span style={{ display: 'block', height: 8, marginTop: 14, borderRadius: 4, background: 'rgba(14,42,33,.2)', overflow: 'hidden' }}>
            <span key={gate.url} style={{ display: 'block', height: '100%', background: 'var(--ink)', animation: `drain ${gate.left}s linear forwards` }} />
          </span>
        </aside>
      )}
      <ol style={{ position: 'absolute', right: 44, bottom: 44, margin: 0, padding: 0, listStyle: 'none', textAlign: 'right', fontSize: 34, lineHeight: '44px', fontWeight: 600, letterSpacing: '-0.015em', textShadow: '0 2px 16px rgba(8,28,21,.9)' }}>
        {state.names.map((n, i, all) => (
          <li key={i} style={{ opacity: .35 + .65 * (i + 1) / all.length }}>{n}</li>
        ))}
      </ol>
      {hero && (
        <div key={hero.key} style={{ position: 'absolute', inset: 0, background: 'var(--brand)', color: 'var(--on-brand)', animation: 'grow .6s cubic-bezier(.3,.7,.2,1)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 60px' }}>
          <b style={{ fontSize: 'clamp(90px, 17vw, 250px)', lineHeight: .9, fontWeight: 700, letterSpacing: '-0.035em', overflowWrap: 'anywhere' }}>{hero.name}</b>
          <span style={{ marginTop: 20, fontSize: 54, lineHeight: '60px', fontWeight: 600, letterSpacing: '-0.025em' }}>Team {hero.team}. Welcome.</span>
        </div>
      )}
    </div>
  );
}
