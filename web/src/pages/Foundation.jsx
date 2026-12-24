import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useApi } from '../api.js';
import { brandVars } from '../brand.js';
import Leaf from '../components/Leaf.jsx';
import Notice from '../components/Notice.jsx';
import { clock, dayOf, monthOf } from '../dates.js';
import { number, placesLeft } from '../ui.js';

// A foundation's own page, in its own colour.
export default function Foundation() {
  const { slug } = useParams();
  const { data, error } = useApi(`/orgs/${encodeURIComponent(slug)}`);
  const [at, setAt] = useState(46); // how far the before picture reaches, in percent
  const box = useRef(null);
  if (!data) return <Notice error={error} />;
  const { org, year, events, places } = data;
  const move = e => { const r = box.current.getBoundingClientRect(); setAt(Math.max(3, Math.min(97, (e.clientX - r.left) / r.width * 100))); };

  return (
    <div style={{ ...brandVars(org.colour), position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#FFFFFF', color: '#0E2A21' }}>
      <header style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 22, paddingBottom: 22, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 30px', fontSize: 18, fontWeight: 600 }}>
        <span style={{ flex: 1, minWidth: 260, display: 'flex', alignItems: 'center', gap: 14, fontSize: 25, fontWeight: 700, letterSpacing: '-0.025em' }}>
          <span aria-hidden="true" style={{ width: 52, height: 52, borderRadius: 26, background: 'var(--brand-button)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="32" height="32" viewBox="0 0 32 32">
              <circle cx="16" cy="16" r="6.5" fill="var(--on-button)" />
              <path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l3.5 3.5M22.5 22.5L26 26M26 6l-3.5 3.5M9.5 22.5L6 26" stroke="var(--on-button)" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </span>
          {org.name}
        </span>
        <a href="#next" style={{ color: '#0E2A21', padding: '10px 0', textDecoration: 'none' }}>Next events</a>
        <a href="#places" style={{ color: '#0E2A21', padding: '10px 0', textDecoration: 'none' }}>Places we keep</a>
        <a href="#next" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 54, padding: '0 24px', borderRadius: 10, background: 'var(--brand-button)', color: 'var(--on-button)', textDecoration: 'none' }}>Join us</a>
      </header>
      <section ref={box} onPointerDown={move} onPointerMove={e => (e.buttons || e.pointerType === 'mouse') && move(e)} style={{ position: 'relative', height: 640, overflow: 'hidden', touchAction: 'pan-y', cursor: 'ew-resize', color: '#FFFFFF' }}>
        <input className="before-after" type="range" min="0" max="100" value={at} onChange={e => setAt(+e.target.value)} aria-label="Before and after" />
        <img src="/img/w1.webp" alt="The school wall after the cleanup" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 72%' }} />
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${100 - at}% 0 0)` }}>
          <img src="/img/w0.webp" alt="The school wall before the cleanup" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 72%' }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(4,26,48,.80), rgba(4,26,48,0) 62%)', pointerEvents: 'none' }} />
        <h1 style={{ position: 'absolute', left: 'clamp(20px, 3.4vw, 48px)', right: 20, top: 44, maxWidth: 1180, fontSize: 'clamp(52px, 7.8vw, 118px)', lineHeight: .92, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance', pointerEvents: 'none' }}>{org.headline}</h1>
        <div className="handle" style={{ position: 'absolute', left: `${at}%`, top: 0, bottom: 0, width: 5, marginLeft: -2, background: '#FFFFFF', pointerEvents: 'none' }}>
          <span style={{ position: 'absolute', left: -28, bottom: 60, width: 62, height: 62, borderRadius: 31, background: '#FFFFFF', color: 'var(--brand-line)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
              <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
            </svg>
          </span>
        </div>
      </section>
      <section className="n" style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 54, paddingBottom: 58, background: 'var(--brand)', color: 'var(--on-brand)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '34px 40px' }}>
        <div>
          <b style={{ display: 'block', fontSize: 'clamp(64px, 7vw, 104px)', lineHeight: .92, letterSpacing: '-0.035em' }}>{year.cleanups}</b>
          <span style={{ display: 'block', marginTop: 12, fontSize: 20, lineHeight: '27px' }}>{year.cleanups === 1 ? 'cleanup' : 'cleanups'} this year</span>
        </div>
        <div>
          <b style={{ display: 'block', fontSize: 'clamp(64px, 7vw, 104px)', lineHeight: .92, letterSpacing: '-0.035em' }}>{number(year.came)}</b>
          <span style={{ display: 'block', marginTop: 12, fontSize: 20, lineHeight: '27px' }}>times somebody came</span>
        </div>
        <div>
          <b style={{ display: 'block', fontSize: 'clamp(64px, 7vw, 104px)', lineHeight: .92, letterSpacing: '-0.035em' }}>{number(year.kg)}</b>
          <span style={{ display: 'block', marginTop: 12, fontSize: 20, lineHeight: '27px' }}>kilos taken to landfill or sold</span>
        </div>
        <div>
          <b style={{ display: 'block', fontSize: 'clamp(64px, 7vw, 104px)', lineHeight: .92, letterSpacing: '-0.035em' }}>{year.alive}</b>
          <span style={{ display: 'block', marginTop: 12, fontSize: 20, lineHeight: '27px' }}>of {year.trees} trees alive</span>
        </div>
      </section>
      <section id="next" style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 84, paddingBottom: 30 }}>
        <h2 style={{ fontSize: 'clamp(44px, 5.6vw, 82px)', lineHeight: .95, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Come to the next one</h2>
        <div className="n" style={{ marginTop: 28 }}>
          {events.map(e => (
            <Link key={e.id} to={`/events/${e.id}`} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 34px', padding: '22px 0', borderTop: '2px solid #DCE5E0', color: '#0E2A21', textDecoration: 'none' }}>
              <b style={{ flex: 'none', width: 170, fontSize: 54, lineHeight: '50px', letterSpacing: '-0.035em' }}>{dayOf(e.startsAt)} {monthOf(e.startsAt)}</b>
              <span style={{ flex: '1 1 320px' }}>
                <b style={{ display: 'block', fontSize: 30, lineHeight: '34px', letterSpacing: '-0.025em' }}>{e.name}</b>
                {e.place}, {clock(e.startsAt)}
              </span>
              <span style={{ fontWeight: 700 }}>{placesLeft(e)}</span>
            </Link>
          ))}
          {!events.length && <p>Nothing is planned yet. <Link to="/events">See every event on the map</Link></p>}
        </div>
      </section>
      <section id="places" style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 60, paddingBottom: 90 }}>
        <h2 style={{ fontSize: 'clamp(44px, 5.6vw, 82px)', lineHeight: .95, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Places we keep</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginTop: 30 }}>
          {places.map(p => (
            <figure key={p.image} style={{ margin: 0 }}>
              <div style={{ height: 460, borderRadius: 14, overflow: 'hidden' }}>
                <img src={`/img/${p.image}.webp`} alt={p.alt} draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: p.pos }} />
              </div>
              <figcaption style={{ padding: '12px 6px 0', fontWeight: 600 }}>{p.tag ? <Link to={`/t/${p.tag}`}>{p.text}</Link> : p.text}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <footer style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 28, paddingBottom: 38, background: 'color-mix(in srgb, var(--brand-button) 9%, #FFFFFF)', display: 'flex', flexWrap: 'wrap', gap: '8px 30px', fontSize: 17 }}>
        <span style={{ flex: 1, minWidth: 240, fontWeight: 700 }}>{org.name}</span>
        <Link to="/help">Privacy</Link>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Leaf size={20} />
          Runs on Saaf Saath
        </Link>
      </footer>
    </div>
  );
}
