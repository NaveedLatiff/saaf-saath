import { useState } from 'react';
import { api } from '../api.js';
import PhoneDemo from '../components/PhoneDemo.jsx';
import SiteHeader from '../components/SiteHeader.jsx';

const PARTS = [
  { id: 'checkin', screen: 'scan', name: 'Check-in and teams', text: 'A changing QR at the gate, teams and tasks, before and after photos.' },
  { id: 'events', screen: 'map', name: 'Events and the map', text: 'Your people find a cleanup near them and join in one tap.' },
  { id: 'trees', screen: 'tree', name: 'Trees that stay alive', text: 'A tag on every tree, a school or shop that waters it, and a photo for a year.' },
  { id: 'report', screen: 'done', name: 'Points and the report', text: 'Levels, certificates, and one page for your donors.' },
];
const HOW_MANY = ['', 'this one part', 'these two parts', 'these three parts', 'all of it'];

export default function Plans() {
  const [on, setOn] = useState([true, true, true, true]);
  const [seen, setSeen] = useState(0); // the part the phone shows
  const [org, setOrg] = useState('');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const n = on.filter(Boolean).length;
  const type = set => e => { set(e.target.value); setErr(''); setSent(false); };
  const flip = i => {
    const next = on.with(i, !on[i]);
    setOn(next); setSent(false);
    if (next[i]) setSeen(i); else if (next.includes(true)) setSeen(next.indexOf(true));
  };
  const heading = sent ? 'We will write to you on WhatsApp' : n ? `Try ${HOW_MANY[n]} at one event, free` : 'Switch on one part first';
  const send = async e => {
    e.preventDefault();
    if (busy || sent) return;
    if (!n) { setErr('Switch on one part first.'); return; }
    setBusy(true); setErr('');
    try { await api('/asks', { method: 'POST', body: { org, phone, parts: PARTS.filter((p, i) => on[i]).map(p => p.id) } }); setSent(true); } catch (error) { setErr(error.message); }
    setBusy(false);
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#FFCE1B', color: '#0E2A21' }}>
      <SiteHeader light leaf="#FFFFFF" />
      <main style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 30, paddingBottom: 84, display: 'flex', flexWrap: 'wrap', gap: '50px 60px', alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 600px', minWidth: 0 }}>
          <h1 style={{ fontSize: 'clamp(56px, 8.4vw, 128px)', lineHeight: .9, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Take only the part you need</h1>
          <p style={{ maxWidth: 620, margin: '24px 0 34px', fontSize: 23, lineHeight: '33px' }}>Switch a part on or off. The phone shows what your people would get.</p>
          <div>
            {PARTS.map((p, i) => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 20, borderTop: '3px solid #0E2A21' }}>
                <button type="button" onClick={() => setSeen(i)} style={{ flex: 1, minWidth: 0, padding: '20px 0 16px', border: 0, background: 'none', textAlign: 'left', opacity: on[i] ? 1 : .7 }}>
                  <b style={{ display: 'block', fontSize: 'clamp(30px, 3.3vw, 46px)', lineHeight: 1.05, letterSpacing: '-0.025em' }}>{p.name}</b>
                  <span style={{ display: 'block', maxWidth: 560, marginTop: 6, fontSize: 18, lineHeight: '26px' }}>{p.text}</span>
                </button>
                <button type="button" role="switch" aria-checked={on[i]} aria-label={p.name} onClick={() => flip(i)} style={{ flex: 'none', width: 86, height: 50, padding: 6, border: 0, borderRadius: 25, background: on[i] ? '#0E2A21' : 'rgba(14,42,33,.32)', transition: 'background-color .2s' }}>
                  <span style={{ display: 'block', width: 38, height: 38, borderRadius: 19, background: '#FFFFFF', transform: `translateX(${on[i] ? 36 : 0}px)`, transition: 'transform .2s' }} />
                </button>
              </div>
            ))}
          </div>
        </section>
        <div className="phone" style={{ flex: 'none', margin: '0 auto' }}>
          <PhoneDemo key={PARTS[seen].screen} start={PARTS[seen].screen} />
        </div>
      </main>
      <section style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 90, paddingBottom: 96, background: '#FFFFFF' }}>
        <h2 style={{ fontSize: 'clamp(44px, 5.6vw, 82px)', lineHeight: .95, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Three ways to have it</h2>
        <div style={{ overflowX: 'auto', marginTop: 34 }}>
          <table className="t n" style={{ width: '100%', minWidth: 820 }}>
            <thead>
              <tr>
                <td style={{ width: '25%' }} />
                <th scope="col" style={{ width: '25%' }}>Inside Saaf Saath</th>
                <th scope="col" style={{ width: '25%' }}>Your own name</th>
                <th scope="col" style={{ width: '25%' }}>On your servers</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">What people see</th>
                <td>Your page in our app</td>
                <td>Your app, your logo and colour</td>
                <td>Your app, your logo and colour</td>
              </tr>
              <tr>
                <th scope="row">Who keeps the data</th>
                <td>We do, and you can export it</td>
                <td>We do, apart from the others</td>
                <td>You do</td>
              </tr>
              <tr>
                <th scope="row">Ready in</th>
                <td>A day</td>
                <td>[YOUR TIME]</td>
                <td>[YOUR TIME]</td>
              </tr>
              <tr>
                <th scope="row">Good for</th>
                <td>A student society, a mosque, a school</td>
                <td>A foundation or a university</td>
                <td>A town office or a ministry</td>
              </tr>
              <tr>
                <th scope="row">Price</th>
                <td>Free for the first event</td>
                <td>[YOUR PRICE] a month</td>
                <td>[YOUR PRICE], once</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 84, paddingBottom: 90, background: '#0E2A21', color: '#FFFFFF', display: 'flex', flexWrap: 'wrap', gap: '40px 80px', alignItems: 'center' }}>
        <h2 style={{ flex: '1 1 420px', fontSize: 'clamp(48px, 6.2vw, 92px)', lineHeight: .93, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{heading}</h2>
        <form onSubmit={send} style={{ flex: '1 1 420px' }}>
          <label style={{ display: 'block', fontWeight: 600 }}>
            Organisation
            <input value={org} onChange={type(setOrg)} maxLength="100" style={{ display: 'block', width: '100%', height: 64, margin: '6px 0 14px', padding: '0 20px', border: 0, borderRadius: 10, background: '#FFFFFF', fontSize: 21, fontWeight: 600 }} />
          </label>
          <label style={{ display: 'block', fontWeight: 600 }}>
            WhatsApp number
            <input value={phone} onChange={type(setPhone)} autoComplete="tel" inputMode="tel" className="n" style={{ display: 'block', width: '100%', height: 64, margin: '6px 0 18px', padding: '0 20px', border: 0, borderRadius: 10, background: '#FFFFFF', fontSize: 21, fontWeight: 600 }} />
          </label>
          <button type="submit" disabled={busy || sent} style={{ minHeight: 64, padding: '0 28px', border: 0, borderRadius: 10, background: '#FFCE1B', fontSize: 21, fontWeight: 700, letterSpacing: '-0.015em' }}>{sent ? 'Sent' : 'Ask for it'}</button>
          <p role="alert" style={{ minHeight: 34, paddingTop: 8, fontSize: 17, fontWeight: 600 }}>{err}</p>
        </form>
      </section>
    </div>
  );
}
