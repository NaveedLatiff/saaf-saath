import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, useApi } from '../api.js';
import City from '../components/City.jsx';
import Notice from '../components/Notice.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { brandVars } from '../brand.js';
import { clock, dayMonth, hours, weekday } from '../dates.js';
import { ALT, cleanSpots, photo, pinOf, placesLeft } from '../ui.js';

const field = { display: 'block', width: '100%', height: 62, margin: '5px 0 14px', padding: '0 20px', border: 0, borderRadius: 10, background: '#FFFFFF', fontSize: 21, fontWeight: 600 };
const inkButton = { width: '100%', minHeight: 66, paddingTop: 0, border: 0, borderRadius: 10, background: '#0E2A21', color: '#FFFFFF', fontSize: 22, fontWeight: 700, letterSpacing: '-0.015em' };

// What happens to the garbage, or who waters the trees.
function wasteOf({ hauler }) {
  const at = hauler.at ? ` at ${clock(hauler.at).replace(' am', '')}` : '';
  if (hauler.kind === 'Waterer') return { title: `${hauler.name} will water them`, text: 'They promised before anything goes in the ground.' };
  if (hauler.kind === 'Kabari only') return { title: `${hauler.name} buys it${at}`, text: 'The kabari weighs it, and it pays for the next gloves. Nothing stays by the road.' };
  return { title: `${hauler.name} takes it all${at}`, text: `${hauler.kind}, straight to the landfill. Nothing stays by the road.` };
}

function JoinForm({ event, onJoined }) {
  const [user, setUser] = useState(undefined); // undefined while we look, null when nobody is signed in
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/me').then(d => setUser(d.user), () => setUser(null)); }, []);

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErr('');
    try { onJoined(await api(`/events/${event.id}/join`, { method: 'POST', body: { phone } })); } catch (error) {
      if (error.status === 401) setUser(null); else setErr(error.message);
    }
    setBusy(false);
  };

  if (user === undefined) return <div style={{ minHeight: 170 }} />;
  if (!user) {
    const next = encodeURIComponent(`/events/${event.id}`);
    return (
      <>
        <p style={{ marginBottom: 18, fontWeight: 600 }}>Make an account with your email, then come back here and press one button.</p>
        <Link to={`/signin?new&next=${next}`} style={{ ...inkButton, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>Make an account</Link>
        <p style={{ marginTop: 14 }}>Already with us? <Link to={`/signin?next=${next}`} style={{ display: 'inline-block', padding: '10px 0', color: 'inherit', fontWeight: 700 }}>Sign in</Link></p>
      </>
    );
  }
  return (
    <>
      <form onSubmit={submit}>
        <p style={{ marginBottom: 12, fontWeight: 600 }}>You are signed in as {user.name}.</p>
        {!user.hasPhone && <label style={{ display: 'block', fontWeight: 600 }}>Mobile number<input value={phone} onChange={e => { setPhone(e.target.value); setErr(''); }} inputMode="tel" autoComplete="tel" placeholder="0300 555 0143" className="n" style={{ ...field, marginBottom: 0 }} /></label>}
        <p role="alert" style={{ minHeight: 30, paddingTop: 4, fontSize: 17, fontWeight: 600, color: 'var(--brand-alert)' }}>{err}</p>
        <button type="submit" disabled={busy} style={inkButton}>{event.left ? 'I am coming' : 'Put me on the waiting list'}</button>
      </form>
      <p style={{ marginTop: 14, fontSize: 16, lineHeight: '23px' }}>{event.organiser.split(' ')[0]} sees your number. Nobody else does.</p>
    </>
  );
}

export default function Event() {
  const { id } = useParams();
  const { data, error } = useApi(`/events/${id}`);
  const [joined, setJoined] = useState(null);
  useEffect(() => setJoined(null), [id]);
  if (!data) return <Notice error={error} />;

  const event = { ...data.event, ...joined?.event }, mine = joined?.mine || data.mine, justJoined = joined?.mine.status === 'coming';
  const waste = wasteOf(event), label = `${event.coming} are coming, ${placesLeft(event)}`;
  const onJoined = result => setJoined(result);

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#FFFFFF', color: '#0E2A21' }}>
      <section style={{ position: 'relative', minHeight: 660, color: '#FFFFFF', background: '#0E2A21' }}>
        <img src={photo(event)} alt={ALT[event.kind]} draggable="false" style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: event.imagePos }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,28,21,.84), rgba(8,28,21,.35) 60%, rgba(8,28,21,.1))' }} />
        <SiteHeader />
        <h1 style={{ position: 'relative', padding: '22px var(--side) 0', maxWidth: 1200, fontSize: 'clamp(60px, 10.2vw, 156px)', lineHeight: .88, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{event.name}</h1>
      </section>
      <div style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', display: 'flex', flexWrap: 'wrap', gap: '40px 72px', alignItems: 'flex-start' }}>
        <main style={{ flex: '999 1 560px', minWidth: 0, padding: '54px 0 80px' }}>
          <p className="n" style={{ fontSize: 'clamp(26px, 2.7vw, 38px)', lineHeight: 1.25, fontWeight: 600, letterSpacing: '-0.015em', textWrap: 'balance' }}>
            {weekday(event.startsAt)} {dayMonth(event.startsAt)}, {hours(event.startsAt, event.endsAt)}.
            <br />
            {event.place}{event.spot && `, ${event.spot}`}.
          </p>
          <div className="n" style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 34, padding: '22px 24px', borderRadius: 14, background: '#DDEFE3' }}>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#0E2A21" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
              <path d="M3 6h11v10H3zM14 10h4l3 3.5V16h-7" />
              <circle cx="7.5" cy="17.5" r="2" />
              <circle cx="17" cy="17.5" r="2" />
            </svg>
            <p>
              <b style={{ display: 'block', fontSize: 23, lineHeight: '28px', letterSpacing: '-0.015em' }}>{waste.title}</b>
              {waste.text}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px 60px', marginTop: 44 }}>
            <div style={{ flex: '1 1 240px' }}>
              <h2 style={{ fontSize: 30, lineHeight: '34px', fontWeight: 700, textWrap: 'balance', letterSpacing: '-0.025em' }}>You bring</h2>
              <p style={{ marginTop: 8 }}>{event.bring || 'A full bottle of water, a cap, and shoes you can wash.'}</p>
            </div>
            <div style={{ flex: '1 1 240px' }}>
              <h2 style={{ fontSize: 30, lineHeight: '34px', fontWeight: 700, textWrap: 'balance', letterSpacing: '-0.025em' }}>Already there</h2>
              <p style={{ marginTop: 8 }}>{event.supplies || event.need}</p>
            </div>
          </div>
          <div style={{ position: 'relative', height: 380, marginTop: 44, borderRadius: 14, overflow: 'hidden' }}>
            <City pins={[pinOf(event)]} clean={cleanSpots(data.clean)} fx={event.mapX} fy={event.mapY} zoom={1.1} />
          </div>
          <p style={{ marginTop: 28 }}>
            {event.organiser} runs this one, for{' '}
            <Link to={`/f/${event.org.slug}`} style={{ fontWeight: 700 }}>{event.org.name}</Link>
            . Under 16? Come with a parent or your school.
          </p>
        </main>
        <aside className="join-card" style={{ flex: '1 1 400px', minWidth: 0, marginTop: -170, marginBottom: 60, position: 'relative', padding: '30px 28px 28px', borderRadius: 14, ...brandVars(event.org.colour), background: 'var(--brand)', color: 'var(--on-brand)', boxShadow: 'var(--brand-edge)' }}>
          <div role="img" aria-label={label} style={{ display: 'grid', gridTemplateColumns: 'repeat(15, 1fr)', gap: 6 }}>
            {Array.from({ length: event.capacity }, (_, i) => (
              <span key={i} style={{ height: 17, borderRadius: 9, background: i < event.coming ? 'var(--on-brand)' : 'color-mix(in srgb, var(--on-brand) 22%, transparent)', animation: justJoined && i === event.coming - 1 ? 'pop .7s' : 'none' }} />
            ))}
          </div>
          <p className="n" style={{ margin: '14px 0 22px', fontWeight: 700 }}>{label}</p>
          {!mine && !event.over && <JoinForm event={event} onJoined={onJoined} />}
          {!mine && event.over && <p style={{ fontWeight: 600 }}>This morning is over. Look at the map for the next one.</p>}
          {mine && (
            <div className="up" role="status">
              <b className="n" style={{ display: 'block', fontSize: 58, lineHeight: '54px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{mine.status === 'coming' ? `You are number ${mine.number}` : `You are number ${mine.number} in the waiting list`}</b>
              <p style={{ margin: '16px 0 20px' }}>{mine.status === 'coming' ? 'We will ask you again the evening before, at 8 pm. At the gate you scan the board and get your team.' : 'When somebody cannot come, the place goes to the first person waiting.'}</p>
              <Link to="/me" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 64, paddingTop: 0, borderRadius: 10, background: '#0E2A21', color: '#FFFFFF', fontSize: 21, fontWeight: 700, textDecoration: 'none' }}>Open my page</Link>
            </div>
          )}
        </aside>
      </div>
      <SiteFooter light />
    </div>
  );
}
