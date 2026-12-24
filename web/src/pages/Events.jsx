import { useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../api.js';
import City from '../components/City.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { dayMonth, dayOf, monthOf, weekday } from '../dates.js';
import { ALT, cleanSpots, count, photo, pinOf, placesLeft, yellowLink } from '../ui.js';

export default function Events() {
  const { data, error } = useApi('/events');
  const [sel, setSel] = useState(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');

  const text = q.trim().toLowerCase();
  const list = (data?.events || []).filter(e => (!kind || e.kind === kind) && `${weekday(e.startsAt)} ${dayMonth(e.startsAt)} ${e.name} ${e.place} ${e.spot}`.toLowerCase().includes(text));
  const picked = list.find(e => e.id === sel) || list[0];
  const clean = cleanSpots(data?.clean || []);
  const heading = error ? 'The map did not open' : !data ? '' : !list.length ? 'Nothing there yet' : `${count(list.length)} ${list.length === 1 ? 'place needs' : 'places need'} you`;

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#0E2A21', color: '#FFFFFF' }}>
      <SiteHeader />
      <main style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'stretch' }}>
        <section style={{ position: 'relative', flex: '999 1 620px', minWidth: 0, height: 860 }}>
          <City pins={list.map(pinOf)} sel={picked?.id} onPick={setSel} clean={clean} fx={picked?.mapX} fy={picked?.mapY} zoom={1.25} ay={.55} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 330, background: 'linear-gradient(180deg, #0E2A21, rgba(14,42,33,0))', pointerEvents: 'none' }} />
          <h1 style={{ position: 'absolute', left: 'var(--side)', right: 20, top: 18, fontSize: 'clamp(48px, 7vw, 104px)', lineHeight: .9, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance', pointerEvents: 'none' }}>{heading}</h1>
        </section>
        <section style={{ flex: '1 1 420px', minWidth: 0, height: 860, padding: '8px 28px 0', display: 'flex', flexDirection: 'column' }}>
          <input value={q} onChange={e => setQ(e.target.value)} aria-label="Area, street or day" placeholder="Area, street or day" style={{ width: '100%', height: 62, padding: '0 20px', border: 0, borderRadius: 10, background: '#FFFFFF', fontSize: 20, fontWeight: 600 }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, margin: '10px 0 14px' }}>
            {['Clean', 'Plant', 'Sort'].map(t => (
              <button key={t} type="button" onClick={() => setKind(kind === t ? '' : t)} aria-pressed={kind === t} style={{ height: 50, paddingTop: 0, border: 0, borderRadius: 10, background: kind === t ? 'var(--brand)' : '#24463A', color: kind === t ? 'var(--on-brand)' : '#FFFFFF', fontSize: 18, fontWeight: 700 }}>{t}</button>
            ))}
          </div>
          <div className="sn" style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingBottom: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {list.map(e => (
              <div key={e.id} style={{ flex: 'none', borderRadius: 14, overflow: 'hidden', background: e === picked ? 'var(--brand)' : '#1C3C31', color: e === picked ? 'var(--on-brand)' : '#FFFFFF', transition: 'background-color .3s' }}>
                <button type="button" onClick={() => setSel(e.id)} aria-expanded={e === picked} className="n" style={{ width: '100%', padding: '14px 18px 12px', border: 0, background: 'none', color: 'inherit', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 18 }}>
                  <b style={{ flex: 'none', width: 58, fontSize: 42, lineHeight: '38px', letterSpacing: '-0.035em' }}>
                    {dayOf(e.startsAt)}
                    <span style={{ display: 'block', fontSize: 16, lineHeight: '20px', letterSpacing: 0, fontWeight: 600 }}>{monthOf(e.startsAt)}</span>
                  </b>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 23, lineHeight: '26px', letterSpacing: '-0.015em' }}>{e.name}</b>
                    <span style={{ display: 'block', marginTop: 3, fontSize: 16, lineHeight: '22px' }}>{e.place}. {placesLeft(e)}</span>
                  </span>
                </button>
                {e === picked && (
                  <div style={{ padding: '0 10px 10px' }}>
                    <img src={photo(e)} alt={ALT[e.kind]} style={{ width: '100%', height: 210, objectFit: 'cover', objectPosition: e.imagePos, borderRadius: 10, display: 'block' }} />
                    <p style={{ margin: '14px 8px', fontSize: 17, lineHeight: '25px' }}>{e.need}</p>
                    <Link to={`/events/${e.id}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 58, paddingTop: 0, borderRadius: 10, background: '#0E2A21', color: '#FFFFFF', fontSize: 19, fontWeight: 700, textDecoration: 'none' }}>See it and join</Link>
                  </div>
                )}
              </div>
            ))}
            {data && !list.length && (
              <div style={{ padding: '30px 4px' }}>
                <h2 style={{ fontSize: 38, lineHeight: '38px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Nobody has started one here</h2>
                <p style={{ margin: '12px 0 20px' }}>Be the first. It takes four questions in the app.</p>
                <Link to="/host/new" style={yellowLink}>Start one</Link>
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
