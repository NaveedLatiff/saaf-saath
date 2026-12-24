import { useState } from 'react';
import AppNav from '../../components/AppNav.jsx';
import City from '../../components/City.jsx';
import Leaf from '../../components/Leaf.jsx';
import { dayOf, monthOf, weekday } from '../../dates.js';
import { ALT, cleanSpots, count, photo, pinOf } from '../../ui.js';

const CARD = 334; // width of a card and its gap

// The first screen of the phone app. Your brand shows it with the colour and name you try.
export default function MapHome({ brand, events, clean = [], onFind, onOpen, onNav }) {
  const [at, setAt] = useState(0);
  const now = events[at] || events[0];
  const scrolled = e => setAt(Math.max(0, Math.min(events.length - 1, Math.round(e.currentTarget.scrollLeft / CARD))));
  return (
    <div style={{ position: 'relative', height: '100%', overflow: 'hidden', background: '#0E2A21', color: '#FFFFFF', fontSize: 18, lineHeight: '25px' }}>
      <div style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}>
        <City clean={cleanSpots(clean)} pins={events.map(pinOf)} sel={now?.id} fx={now?.mapX} fy={now?.mapY} zoom={1.35} ay={.4} />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 270, background: 'linear-gradient(180deg, rgba(8,28,21,.86), rgba(8,28,21,0))', pointerEvents: 'none' }} />
      <header style={{ position: 'absolute', left: 22, right: 22, top: 22, display: 'flex', alignItems: 'center', gap: 9, fontSize: 20, fontWeight: 700, letterSpacing: '-0.015em' }}>
        <Leaf size={26} />
        <span style={{ flex: 1 }}>{brand}</span>
        <button type="button" onClick={onFind} aria-label="Find an event" style={{ width: 48, height: 48, margin: '-10px -6px', border: 0, borderRadius: 24, background: 'rgba(14,42,33,.72)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </svg>
        </button>
      </header>
      <h1 className="up" style={{ position: 'absolute', left: 22, right: 60, top: 66, fontSize: 42, lineHeight: '41px', fontWeight: 700, letterSpacing: '-0.025em', textWrap: 'balance', textShadow: '0 1px 14px rgba(6,22,16,.55)' }}>{events.length ? `${count(events.length)} ${events.length === 1 ? 'place needs' : 'places need'} you` : 'Nothing new this week'}</h1>
      <div className="sn" onScroll={scrolled} style={{ position: 'absolute', left: 0, right: 0, bottom: 96, height: 254, padding: '0 22px', display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', scrollPadding: 22 }}>
        {events.map(e => (
          <button key={e.id} type="button" onClick={() => onOpen?.(e)} style={{ position: 'relative', flex: 'none', width: 322, height: 246, padding: 0, border: 0, borderRadius: 28, overflow: 'hidden', background: '#0E2A21', color: '#FFFFFF', textAlign: 'left', scrollSnapAlign: 'start', boxShadow: '0 18px 40px rgba(4,16,11,.45)' }}>
            <img src={photo(e)} alt={ALT[e.kind]} draggable="false" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: e.imagePos }} />
            <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,28,21,0) 28%, rgba(8,28,21,.93) 82%)' }} />
            <span className="n" style={{ position: 'absolute', left: 16, top: 16, padding: '7px 12px 5px', borderRadius: 12, background: 'var(--brand)', color: 'var(--on-brand)', fontSize: 17, lineHeight: '21px', fontWeight: 700 }}>{`${weekday(e.startsAt).slice(0, 3)} ${dayOf(e.startsAt)} ${monthOf(e.startsAt)}`}</span>
            <span style={{ position: 'absolute', left: 20, right: 20, bottom: 17 }}>
              <b style={{ display: 'block', fontSize: 28, lineHeight: '29px', fontWeight: 700, letterSpacing: '-0.025em' }}>{e.name}</b>
              <span className="n" style={{ display: 'block', marginTop: 5, fontSize: 17, lineHeight: '23px' }}>{e.coming} of {e.capacity} {e.kind === 'Plant' ? 'trees have a home' : 'people'}</span>
            </span>
          </button>
        ))}
        <span style={{ flex: 'none', width: 24 }} />
      </div>
      <AppNav on="map" onGo={onNav} />
    </div>
  );
}
