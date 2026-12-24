import { useState } from 'react';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';

const QUESTIONS = [
  ['Do I need the app to come?', 'No. Make an account on this website, join, and scan the board by the gate.'],
  ['Is it safe?', 'Every team has a leader, gloves and a first aid box. Nobody touches glass, needles or chemicals. The leader calls for those.'],
  ['I cannot come after all. What now?', 'Press I cannot come on your dashboard. Your place goes to the next person waiting.'],
  ['Can children come?', 'Under 16, with a parent or a teacher.'],
  ['Where does the garbage go?', 'Every event names who takes it before anyone can join. The weight is on the Results page afterwards.'],
  ['What do I get for my points?', 'Levels that let you lead a team or run an event, and a certificate your university can check. There is no cash.'],
  ['My tree died. Am I in trouble?', 'No. Tell us on the page of your tree. It is counted in the report, and you get a new sapling.'],
  ['There is a pile outside my house today.', 'For daily collection call 1128, the Solid Waste Board. We help when a place needs many hands.'],
];

export default function Help() {
  const [open, setOpen] = useState(0);
  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#FFFFFF', color: '#0E2A21' }}>
      <SiteHeader light />
      <main style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 34, paddingBottom: 90, display: 'flex', flexWrap: 'wrap', gap: '40px 80px' }}>
        <h1 style={{ flex: '1 1 360px', fontSize: 'clamp(60px, 8.2vw, 124px)', lineHeight: .9, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Before your first Sunday</h1>
        <div style={{ flex: '1.5 1 520px', minWidth: 0 }}>
          {QUESTIONS.map(([question, reply], i) => (
            <div key={i} style={{ borderTop: '2px solid #DCE5E0' }}>
              <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} style={{ width: '100%', minHeight: 76, padding: '18px 0 14px', border: 0, background: 'none', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 20, fontSize: 25, lineHeight: '30px', fontWeight: 700, letterSpacing: '-0.015em' }}>
                <span style={{ flex: 1 }}>{question}</span>
                <span aria-hidden="true" style={{ flex: 'none', width: 44, height: 44, borderRadius: 22, background: open === i ? '#FFCE1B' : '#E3EBE6', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${open === i ? 45 : 0}deg)`, transition: 'transform .25s' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </button>
              {open === i && (
                <p style={{ maxWidth: 640, padding: '0 60px 24px 0' }}>{reply}</p>
              )}
            </div>
          ))}
        </div>
      </main>
      <section style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 84, paddingBottom: 90, background: '#E7F1EA' }}>
        <h2 style={{ maxWidth: 900, fontSize: 'clamp(44px, 5.6vw, 82px)', lineHeight: .95, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>What we keep about you</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '30px 48px', marginTop: 36 }}>
          <div>
            <h3 style={{ fontSize: 25, lineHeight: '30px', letterSpacing: '-0.015em' }}>Your number</h3>
            <p style={{ marginTop: 8 }}>Only the organiser of an event you joined can see it, until the event is closed.</p>
          </div>
          <div>
            <h3 style={{ fontSize: 25, lineHeight: '30px', letterSpacing: '-0.015em' }}>Where you are</h3>
            <p style={{ marginTop: 8 }}>We do not ask for it. The code at the gate shows that you came.</p>
          </div>
          <div>
            <h3 style={{ fontSize: 25, lineHeight: '30px', letterSpacing: '-0.015em' }}>Your photos</h3>
            <p style={{ marginTop: 8 }}>Photos of places. Please leave faces out. The place hidden in the photo is removed before it is sent.</p>
          </div>
          <div>
            <h3 style={{ fontSize: 25, lineHeight: '30px', letterSpacing: '-0.015em' }}>Leaving</h3>
            <p style={{ marginTop: 8 }}>To delete your account, ask the foundation whose events you joined.</p>
          </div>
        </div>
      </section>
      <SiteFooter light />
    </div>
  );
}
