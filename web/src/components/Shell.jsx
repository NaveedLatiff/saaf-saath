import { MyHeader } from './DeskHeader.jsx';
import SiteFooter from './SiteFooter.jsx';
import SiteHeader from './SiteHeader.jsx';

export const h2 = { fontSize: 22, lineHeight: '27px', fontWeight: 700, letterSpacing: '-0.025em', textWrap: 'balance' };
export const card = { minWidth: 0, padding: '22px 24px', border: '1px solid #DCE5E0', borderRadius: 10, background: '#FFFFFF' };
export const field = { display: 'block', width: '100%', height: 54, marginTop: 5, padding: '0 18px', border: '2px solid #0E2A21', borderRadius: 8, background: '#FFFFFF', fontSize: 18, fontWeight: 600 };
export const button = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 62, padding: '0 28px', border: 0, borderRadius: 10, background: 'var(--brand)', color: 'var(--on-brand)', fontSize: 20, lineHeight: '25px', fontWeight: 700, letterSpacing: '-0.015em', textDecoration: 'none' };
export const quiet = { ...button, background: '#E3EBE6', color: '#0E2A21' };
export const alertText = { minHeight: 30, fontSize: 17, lineHeight: '24px', fontWeight: 600, color: '#A32A16' };

export const Sample = () => <p style={{ marginBottom: 22 }}><b style={{ padding: '8px 14px 5px', borderRadius: 8, background: '#E3EBE6', fontSize: 16 }}>Sample numbers, for the demo</b></p>;

// A white page of the website with a big title
export default function Shell({ title, lead, children, wide = false }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', overflowX: 'clip', background: '#FFFFFF', color: '#0E2A21' }}>
      <SiteHeader light />
      <main style={{ flex: 1, width: '100%', maxWidth: wide ? 1500 : 1080, padding: '26px var(--side) 80px' }}>
        <h1 style={{ maxWidth: 1000, fontSize: 'clamp(48px, 7vw, 100px)', lineHeight: .92, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance', overflowWrap: 'anywhere' }}>{title}</h1>
        {lead && <p style={{ maxWidth: 640, marginTop: 20, fontSize: 21, lineHeight: '31px' }}>{lead}</p>}
        <div style={{ marginTop: 40 }}>{children}</div>
      </main>
      <SiteFooter light />
    </div>
  );
}

// A page with the menu on the left, for people who are signed in
export function DeskShell({ title, lead, children, narrow = false, actions }) {
  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 18, lineHeight: '26px', overflowX: 'clip', background: '#F2F5F3', color: '#0E2A21' }}>
      <MyHeader />
      <main style={{ padding: '32px var(--side) 60px' }}>
        <div style={{ maxWidth: narrow ? 980 : 'none' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px 24px', marginBottom: 22 }}>
            <div style={{ flex: '1 1 340px', minWidth: 0 }}>
              <h1 style={{ fontSize: 36, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.035em', overflowWrap: 'anywhere' }}>{title}</h1>
              {lead && <p style={{ marginTop: 4, color: '#3C5349' }}>{lead}</p>}
            </div>
            {actions}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
