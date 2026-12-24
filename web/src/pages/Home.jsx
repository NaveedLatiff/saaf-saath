import { useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../api.js';
import City from '../components/City.jsx';
import Leaf from '../components/Leaf.jsx';
import PhoneDemo from '../components/PhoneDemo.jsx';
import { useWipe } from '../useWipe.js';
import { COLOURS } from '../brand.js';
import { yellowLink } from '../ui.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// An example year, one more place for each month.
const PLACES = [0, 4, 9, 15, 24, 31, 37, 46, 58, 71, 83, 97, 112];
const SPOTS = [[588, 207, .055], [340, 405, .05], [720, 572, .07], [240, 560, .05], [840, 330, .055], [440, 480, .06], [380, 264, .055], [1000, 520, .075], [620, 420, .06], [200, 330, .055], [540, 660, .07], [930, 180, .075]];
const PICKS = COLOURS.filter(c => c[1] !== 'Orange');

export default function Home() {
  const { box, canvas, percent, done, glove, move, leave, finish } = useWipe('/img/w0.webp');
  const [month, setMonth] = useState(5);
  const [years, setYears] = useState(0);
  const [org, setOrg] = useState('Your foundation');
  const [colour, setColour] = useState(0);
  const next = useApi('/events').data?.events[0];

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', background: '#0E2A21', color: '#FFFFFF', fontSize: 20, lineHeight: '29px' }}>
      <section ref={box} onPointerMove={move} onPointerLeave={leave} style={{ position: 'relative', height: 900, overflow: 'hidden', cursor: 'none', touchAction: 'pan-y' }}>
        <img src="/img/w1.webp" alt="A Karachi pavement, clean, with a wall of painted leaves" draggable="false" style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 70%' }} />
        <canvas ref={canvas} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', opacity: done ? 0 : 1, transition: 'opacity 1.1s' }} />
        <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 560, background: 'linear-gradient(180deg, rgba(8,28,21,.84), rgba(8,28,21,.42) 52%, rgba(8,28,21,0))', pointerEvents: 'none' }} />
        <header style={{ position: 'absolute', zIndex: 4, left: 'var(--side)', right: 'var(--side)', top: 22, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px clamp(20px, 2.4vw, 34px)', fontSize: 18, fontWeight: 600 }}>
          <span style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 11, fontSize: 26, fontWeight: 700, letterSpacing: '-0.025em' }}>
            <Leaf size={32} />
            Saaf Saath
          </span>
          <Link to="/events" style={{ color: '#FFFFFF', padding: '10px 0', textDecoration: 'none' }}>Find an event</Link>
          <Link to="/organisations" style={{ color: '#FFFFFF', padding: '10px 0', textDecoration: 'none' }}>For organisations</Link>
          <Link to="/help" style={{ color: '#FFFFFF', padding: '10px 0', textDecoration: 'none' }}>Help</Link>
          <Link to="/results" style={{ color: '#FFFFFF', padding: '10px 0', textDecoration: 'none' }}>Results</Link>
          <Link to="/signin" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#FFCE1B', color: '#0E2A21', lineHeight: '26px', fontWeight: 700, letterSpacing: '-0.015em', textDecoration: 'none', minHeight: 50, padding: '0 22px', borderRadius: 10, fontSize: 18 }}>Sign in</Link>
        </header>
        <h1 className="hh" style={{ position: 'absolute', left: 'clamp(20px, 3.2vw, 44px)', right: 16, maxWidth: 1240, fontSize: 'clamp(64px, 11.4vw, 176px)', lineHeight: .88, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance', pointerEvents: 'none' }}>{done ? 'Now do it for real.' : 'Go on. Wipe it.'}</h1>
        <div style={{ position: 'absolute', zIndex: 4, left: 'var(--side)', right: 'var(--side)', bottom: 40, display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '18px 30px' }}>
          <b className="n" style={{ flex: 1, minWidth: 270, fontSize: 120, lineHeight: '92px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance', textShadow: '0 2px 24px rgba(8,28,21,.7)', pointerEvents: 'none' }}>
            {percent}%
            <span style={{ marginLeft: 14, fontSize: 26, letterSpacing: '-0.015em' }}>clean</span>
          </b>
          {!done && (
            <button type="button" onClick={finish} style={{ minHeight: 62, padding: '0 28px', border: 0, borderRadius: 10, background: 'rgba(14,42,33,.82)', color: '#FFFFFF', fontSize: 20, fontWeight: 600 }}>Clean all of it</button>
          )}
          {done && (
            <Link to={next ? `/events/${next.id}` : '/events'} style={yellowLink}>Come on Sunday</Link>
          )}
        </div>
        <span aria-hidden="true" style={{ position: 'absolute', zIndex: 3, left: glove.x, top: glove.y, width: 150, height: 150, margin: '-75px 0 0 -75px', borderRadius: '50%', border: '5px solid #FFCE1B', opacity: glove.on, pointerEvents: 'none', transition: 'opacity .2s' }} />
      </section>
      <section style={{ position: 'relative', height: 900 }}>
        <City clean={SPOTS.slice(0, month)} fx={500} fy={400} zoom={1.1} ay={.52} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 420, background: 'linear-gradient(180deg, #0E2A21, rgba(14,42,33,0))', pointerEvents: 'none' }} />
        <h2 style={{ position: 'absolute', left: 'var(--side)', right: 20, top: 60, maxWidth: 900, fontSize: 'clamp(48px, 6.6vw, 96px)', lineHeight: .94, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>The city is grey until somebody shows up</h2>
        <div style={{ position: 'absolute', left: 'clamp(14px, 3.4vw, 48px)', right: 'clamp(14px, 3.4vw, 48px)', bottom: 44, padding: '24px 28px 14px', borderRadius: 14, background: '#0E2A21', display: 'flex', flexWrap: 'wrap', gap: '6px 44px', alignItems: 'center' }}>
          <b className="n" style={{ fontSize: 92, lineHeight: '80px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance', color: '#FFCE1B', flex: 'none' }}>
            {PLACES[month]}{' '}
            <span style={{ marginLeft: 14, fontSize: 26, letterSpacing: '-0.015em', color: '#FFFFFF' }}>places cleaned</span>
          </b>
          <div style={{ flex: '1 1 260px' }}>
            <input className="yr" type="range" min="0" max="12" value={month} onChange={e => setMonth(+e.target.value)} aria-label="Month" />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: -8 }}>
              <span>January</span>
              <b>{month ? MONTHS[month - 1] : 'Nobody yet'}</b>
              <span>December</span>
            </div>
          </div>
          <p style={{ flex: '1 0 100%', fontSize: 16, lineHeight: '22px', color: '#B9CBC3' }}>Example year. A place turns grey again if nobody returns in 60 days.</p>
        </div>
      </section>
      <section id="sunday" style={{ background: '#FFCE1B', color: '#0E2A21', padding: '96px var(--side) 0', overflow: 'hidden' }}>
        <h2 style={{ maxWidth: 1160, fontSize: 'clamp(52px, 8.2vw, 124px)', lineHeight: .92, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Nobody stands around holding an empty bag</h2>
        <p style={{ maxWidth: 660, marginTop: 24, fontSize: 24, lineHeight: '34px' }}>Scan the board and you have a team, a job and a corner of the street. These three phones are live, so press them.</p>
        <div className="sn" style={{ display: 'flex', justifyContent: 'space-between', gap: 30, margin: '56px calc(-1 * var(--side)) 0', padding: '0 var(--side)', height: 760, overflowX: 'auto', overflowY: 'hidden' }}>
          <PhoneDemo start="scan" top={44} />
          <PhoneDemo start="bags" top={0} />
          <PhoneDemo start="done" top={44} />
        </div>
      </section>
      <section id="tree" style={{ position: 'relative', height: 900, overflow: 'hidden' }}>
        <img src="/img/w2.webp" alt="Three saplings in green guards along the painted wall" draggable="false" style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 60%' }} />
        <div style={{ position: 'absolute', inset: 0, opacity: Math.max(0, Math.min(1, (years - 12) / 70)) }}>
          <img src="/img/w3.webp" alt="The same three trees grown tall, shading the pavement" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 60%' }} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 520, background: 'linear-gradient(180deg, rgba(8,28,21,.9), rgba(8,28,21,0))', pointerEvents: 'none' }} />
        <h2 style={{ position: 'absolute', left: 'var(--side)', right: 20, top: 64, maxWidth: 1100, fontSize: 'clamp(52px, 8.2vw, 124px)', lineHeight: .92, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{years < 12 ? 'Planting takes a minute' : years < 70 ? 'Keeping it alive takes a person' : 'Then the street has shade'}</h2>
        <div style={{ position: 'absolute', left: 'clamp(14px, 3.4vw, 48px)', right: 'clamp(14px, 3.4vw, 48px)', bottom: 40, padding: '26px 28px 18px', borderRadius: 14, background: '#0E2A21', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '4px 44px', alignItems: 'center' }}>
          <p style={{ fontSize: 22, lineHeight: '32px' }}>A tree goes in the ground only when a school, a shop or a mosque has promised to water it. We ask for a photo on day 30, 90, 180 and 365, and we show the ones that died.</p>
          <input className="yr" type="range" min="0" max="100" value={years} onChange={e => setYears(+e.target.value)} aria-label="Years since planting" />
        </div>
      </section>
      <section id="yours" style={{ padding: '110px var(--side)', display: 'flex', flexWrap: 'wrap', gap: '60px 80px', alignItems: 'center' }}>
        <div style={{ flex: '999 1 340px', minWidth: 0 }}>
          <h2 style={{ fontSize: 'clamp(52px, 7.4vw, 112px)', lineHeight: .93, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Put your name on the board</h2>
          <p style={{ maxWidth: 600, marginTop: 26, fontSize: 23, lineHeight: '34px', color: '#D3E0DA' }}>For foundations, universities and town offices. Take the whole app, or only the check-in. You get a report of who came, what was lifted and which trees are alive.</p>
          <label style={{ display: 'block', maxWidth: 520, marginTop: 34, fontWeight: 600 }}>
            Your organisation
            <input value={org} onChange={e => setOrg(e.target.value)} maxLength="22" style={{ display: 'block', width: '100%', height: 66, marginTop: 8, padding: '0 20px', border: 0, borderRadius: 10, background: '#FFFFFF', fontSize: 24, fontWeight: 600 }} />
          </label>
          <div style={{ display: 'flex', gap: 12, margin: '18px 0 34px' }}>
            {PICKS.map(([hex, label], i) => (
              <button key={i} type="button" onClick={() => setColour(i)} aria-label={label} aria-pressed={i === colour} style={{ flex: 'none', width: 56, height: 56, borderRadius: 28, border: `6px solid ${i === colour ? '#8FB3A3' : '#24463A'}`, background: hex }} />
            ))}
          </div>
          <Link to="/organisations" style={yellowLink}>See what you can take</Link>
        </div>
        <div style={{ margin: '0 auto', flex: 'none', width: 'min(420px, 100%)', transform: 'rotate(3deg)' }}>
          <div style={{ height: 690, padding: '34px 30px', borderRadius: 8, background: PICKS[colour][0], color: PICKS[colour][2], textAlign: 'center', boxShadow: '0 40px 80px rgba(0,0,0,.45)', transition: 'background-color .4s', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <b style={{ fontSize: 66, lineHeight: '60px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>
              Scan to
              <br />
              check in
            </b>
            <span style={{ margin: '32px 0 28px', padding: 20, borderRadius: 10, background: '#FFFFFF' }}>
              <img src="/img/qr.webp" alt="QR code" draggable="false" style={{ display: 'block', objectFit: 'cover', objectPosition: '50% 50%', width: 256, height: 256, imageRendering: 'pixelated' }} />
            </span>
            <b style={{ marginTop: 'auto', fontSize: 40, lineHeight: '42px', letterSpacing: '-0.025em', overflowWrap: 'anywhere' }}>{org || 'Your name'}</b>
            <span lang="ur" dir="rtl" style={{ fontFamily: 'var(--urdu)', fontSize: 34, lineHeight: '84px' }}>صاف ساتھ</span>
          </div>
        </div>
      </section>
      <footer style={{ padding: '34px var(--side) 44px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 30px', borderTop: '1px solid #2C4C40' }}>
        <span style={{ flex: 1, minWidth: 260, display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 22, letterSpacing: '-0.015em' }}>
          <Leaf size={26} />
          Saaf Saath, Karachi
        </span>
        <Link to="/help" style={{ color: '#FFFFFF' }}>Help and privacy</Link>
        <Link to="/signin" style={{ color: '#FFFFFF' }}>Organisation sign in</Link>
        <Link to="/how" style={{ color: '#FFFFFF' }}>How it works</Link>
      </footer>
    </div>
  );
}
