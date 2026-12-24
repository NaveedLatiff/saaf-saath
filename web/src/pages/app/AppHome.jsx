import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, useApi } from '../../api.js';
import { brandVars } from '../../brand.js';
import AppNav from '../../components/AppNav.jsx';
import Notice from '../../components/Notice.jsx';
import { clock, dayMonth, weekday } from '../../dates.js';
import { bigButton, number } from '../../ui.js';
import MapHome from './MapHome.jsx';
import Scan from './Scan.jsx';
import TreeScreen from './TreeScreen.jsx';

const link = { ...bigButton, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' };
const title = { fontSize: 44, lineHeight: '42px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' };
const row = { display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderRadius: 20, background: '#24463A', color: '#FFFFFF', textDecoration: 'none' };
const Page = ({ children }) => <main className="up" style={{ position: 'absolute', inset: '0 0 88px', overflowY: 'auto', padding: '30px 22px 34px', display: 'flex', flexDirection: 'column', gap: 18 }}>{children}</main>;

function SignInFirst({ tab, text }) {
  return <Page><h1 style={title}>{text}</h1><p>Your points and your trees stay with your account.</p><Link to={`/signin?new&next=/app/${tab}`} style={link}>Make an account</Link><Link to={`/signin?next=/app/${tab}`} style={{ alignSelf: 'center', padding: 10, color: '#FFFFFF', fontWeight: 700 }}>Sign in</Link></Page>;
}

function League() {
  const { data, error } = useApi('/league');
  if (!data) return <Page><p role="status">{error ? error.message : 'One moment.'}</p></Page>;
  return (
    <Page>
      <h1 style={title}>Most points so far</h1>
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
        {data.people.map((p, i) => <li key={i} className="n" style={{ ...row, ...(p.me && { background: 'var(--brand)', color: 'var(--on-brand)' }) }}><b style={{ width: 30 }}>{i + 1}</b><span style={{ flex: 1, fontWeight: 600 }}>{p.me ? `${p.name}, you` : p.name}</span><b>{number(p.points)}</b></li>)}
      </ol>
    </Page>
  );
}

function Me({ my, onOut }) {
  return (
    <Page>
      <h1 style={title}>{my.name}</h1>
      <p className="n"><b style={{ display: 'block', fontSize: 84, lineHeight: '78px', letterSpacing: '-0.035em', color: 'var(--brand)' }}>{number(my.points)}</b>points. {my.level}, {my.came} {my.came === 1 ? 'event' : 'events'}.</p>
      {my.guest && <Link to="/signin?new&next=/app/me" style={link}>Add an email, keep your points</Link>}
      <h2 style={{ fontSize: 25, lineHeight: '30px', letterSpacing: '-0.015em' }}>{my.events.length ? 'You are coming to' : 'You have not joined anything yet'}</h2>
      {my.events.map(e => (
        <Link key={e.id} to={e.here ? `/app/day/${e.id}` : `/events/${e.id}`} style={row}>
          <span style={{ flex: 1 }}><b style={{ display: 'block', fontSize: 20 }}>{e.name}</b>{weekday(e.startsAt)} {dayMonth(e.startsAt)}, {clock(e.startsAt)}</span>
          <b style={{ color: 'var(--brand)' }}>{e.done ? 'Done' : e.here ? 'Go on' : e.status === 'waiting' ? 'Waiting' : 'Coming'}</b>
        </Link>
      ))}
      {!my.events.length && <Link to="/app" style={link}>Look at the map</Link>}
      <button type="button" onClick={onOut} style={{ minHeight: 48, marginTop: 'auto', border: 0, background: 'none', color: '#FFFFFF', fontSize: 18, fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 4 }}>Sign out</button>
    </Page>
  );
}

// The phone app: map, league, scan, my tree, me.
export default function AppHome() {
  const { tab = 'map' } = useParams(), go = useNavigate();
  const { data, error } = useApi('/events');
  const [my, setMy] = useState(undefined); // null when nobody is signed in
  const [scanHelp, setScanHelp] = useState(false);
  useEffect(() => { api('/my').then(setMy, () => setMy(null)); setScanHelp(false); }, [tab]);
  const nav = id => go(id === 'map' ? '/app' : `/app/${id}`);
  const signOut = async () => { try { await api('/auth/out', { method: 'POST' }); go('/app'); } catch { /* still signed in, so stay here */ } };
  if (!data) return <Notice error={error} dark />;
  const org = data.events[0]?.org, waiting = my === undefined;
  return (
    <div style={{ ...brandVars(org?.colour), position: 'relative', height: '100dvh', maxWidth: 560, margin: '0 auto', overflow: 'hidden', containerType: 'size', background: '#0E2A21', color: '#FFFFFF', fontSize: 18, lineHeight: '26px' }}>
      {tab === 'map' && <MapHome brand={org?.app || 'Saaf Saath'} events={data.events} clean={data.clean} onFind={() => go('/events')} onOpen={e => go(`/events/${e.id}`)} onNav={nav} />}
      {tab === 'scan' && !scanHelp && <Scan onFound={() => setScanHelp(true)} onBack={() => go('/app')} onHelp={() => setScanHelp(true)} />}
      {tab === 'scan' && scanHelp && <Page><h1 style={title}>Use your phone's own camera</h1><p>Open the camera and point it at the board. Press the link that comes up, and you are in your team.</p><p>No camera? Tell your name to the organiser at the gate.</p><button type="button" onClick={() => go('/app')} style={bigButton}>Back to the map</button></Page>}
      {tab === 'league' && <League />}
      {tab === 'tree' && !waiting && (!my ? <SignInFirst tab="tree" text="Your tree lives here" /> : my.tree ? <TreeScreen home={my.tree.home} days={my.tree.days} nextText={`Its tag is ${my.tree.tag}.`} /> : <Page><h1 style={title}>You have no tree yet</h1><p>Come to a planting. A school or a shop promises to water the tree, and you watch it grow here.</p><Link to="/events" style={link}>Find a planting</Link></Page>)}
      {tab === 'me' && !waiting && (my ? <Me my={my} onOut={signOut} /> : <SignInFirst tab="me" text="Who are you?" />)}
      {tab !== 'map' && <AppNav on={tab} onGo={nav} />}
    </div>
  );
}
