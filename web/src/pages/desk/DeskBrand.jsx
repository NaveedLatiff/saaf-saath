import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api.js';
import { COLOURS, brandVars } from '../../brand.js';
import DeskHeader from '../../components/DeskHeader.jsx';
import Notice from '../../components/Notice.jsx';
import { useDesk } from '../../useDesk.js';
import MapHome from '../app/MapHome.jsx';

export default function DeskBrand() {
  const { data, setData, error } = useDesk('/desk/brand');
  const [form, setForm] = useState(null); // { name, colour, yes: [ids of the people who can approve] }
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data && !form) setForm({ name: data.look.app, colour: data.look.colour, yes: data.team.filter(t => t.yes).map(t => t.id) });
  }, [data]);
  if (!data || !form) return <Notice error={error} />;

  const shown = form.name.trim() || 'Your name';
  const can = t => form.yes.includes(t.id);
  const change = part => { setForm(f => ({ ...f, ...part })); setSaved(false); setErr(''); };
  const toggle = t => {
    if (t.you) { setSaved(false); setErr('You cannot take away your own yes. Ask somebody else who can approve.'); return; }
    change({ yes: can(t) ? form.yes.filter(id => id !== t.id) : [...form.yes, t.id] });
  };
  const save = async () => {
    setBusy(true); setErr('');
    try {
      const now = await api('/desk/brand', { method: 'PATCH', body: form });
      setData(d => ({ ...d, ...now }));
      setSaved(true);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#F2F5F3', color: '#0E2A21' }}>
      <DeskHeader org={data.org} />
      <main style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 32, paddingBottom: 80, display: 'flex', flexWrap: 'wrap', gap: '44px 70px', alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 480px', minWidth: 0 }}>
          <h1 style={{ fontSize: 36, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Make it yours</h1>
          <p style={{ maxWidth: 540, margin: '16px 0 30px' }}>Everything changes as you type: the app, the board at the gate and the report.</p>
          <label style={{ display: 'block', maxWidth: 540, fontWeight: 600 }}>
            Name in the app
            <input value={form.name} onChange={e => change({ name: e.target.value })} maxLength="18" style={{ display: 'block', width: '100%', height: 66, marginTop: 6, padding: '0 20px', border: '2px solid #0E2A21', borderRadius: 10, background: '#FFFFFF', fontSize: 23, fontWeight: 600 }} />
          </label>
          <p id="cl" style={{ marginTop: 26, fontWeight: 600 }}>Colour</p>
          <div role="group" aria-labelledby="cl" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
            {COLOURS.map(([hex, label]) => (
              <button key={hex} type="button" onClick={() => change({ colour: hex })} aria-pressed={form.colour === hex} aria-label={label} style={{ width: 68, height: 68, borderRadius: 34, border: `7px solid ${form.colour === hex ? '#0E2A21' : '#DCE5E0'}`, background: hex }} />
            ))}
          </div>
          <p style={{ marginTop: 14, fontSize: 17, lineHeight: '25px' }}>Red for danger and green for done never change, so nobody has to learn them twice.</p>
          <h2 style={{ marginTop: 50, fontSize: 38, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Who can say yes</h2>
          <div style={{ maxWidth: 640, marginTop: 14 }}>
            {data.team.map(t => (
              <div key={t.id} style={{ minHeight: 76, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 16px', padding: '10px 0', borderBottom: '2px solid #DCE5E0' }}>
                <span style={{ flex: 1, minWidth: 200 }}>
                  <b style={{ display: 'block', fontSize: 21, lineHeight: '26px' }}>{t.name}</b>
                  <span style={{ fontSize: 17, lineHeight: '23px' }}>{t.title}</span>
                </span>
                <button type="button" onClick={() => toggle(t)} aria-pressed={can(t)} style={{ minHeight: 48, padding: '0 18px', border: 0, borderRadius: 10, background: can(t) ? '#CFE8D7' : '#E3EBE6', fontSize: 17, fontWeight: 700 }}>{can(t) ? 'Can approve' : 'Cannot approve'}</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={save} disabled={busy} style={{ minHeight: 60, padding: '0 26px', border: 0, borderRadius: 10, background: '#FFCE1B', color: '#0E2A21', fontSize: 20, lineHeight: '25px', fontWeight: 700, letterSpacing: '-0.015em', marginTop: 34 }}>{saved ? 'Saved' : 'Save the changes'}</button>
          <p role="status" style={{ minHeight: 34, marginTop: 14, fontWeight: 600, color: err ? '#A32A16' : undefined }}>{err || (saved && <Link to={`/f/${data.look.slug}`}>See your own page</Link>)}</p>
        </section>
        <div className="preview" inert style={{ ...brandVars(form.colour), flex: 'none', margin: '0 auto', display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ width: 300, height: 520, marginRight: -46, marginBottom: 40, padding: '30px 60px 24px 24px', borderRadius: 8, background: 'var(--brand)', color: 'var(--on-brand)', boxShadow: 'var(--brand-edge)', transition: 'background-color .4s', display: 'flex', flexDirection: 'column' }}>
            <b style={{ fontSize: 45, lineHeight: '42px', letterSpacing: '-0.035em' }}>
              Scan to
              <br />
              check in
            </b>
            <span style={{ width: 200, marginTop: 24, padding: 16, borderRadius: 10, background: '#FFFFFF' }}>
              <img src="/img/qr.webp" alt="QR code" draggable="false" style={{ display: 'block', objectFit: 'cover', objectPosition: '50% 50%', width: 168, height: 168, imageRendering: 'pixelated' }} />
            </span>
            <b style={{ marginTop: 'auto', fontSize: 27, lineHeight: '30px', letterSpacing: '-0.025em', overflowWrap: 'anywhere' }}>{shown}</b>
          </div>
          <div style={{ position: 'relative', padding: 14, borderRadius: 14, background: '#0E2A21', boxShadow: '0 0 0 8px #FFFFFF' }}>
            <div style={{ position: 'relative', width: 390, height: 844, borderRadius: 14, overflow: 'hidden', transform: 'translateZ(0)' }}>
              <MapHome brand={shown} events={data.events} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
