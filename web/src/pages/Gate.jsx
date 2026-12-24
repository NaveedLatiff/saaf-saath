import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, useApi } from '../api.js';
import { brandVars } from '../brand.js';
import Notice from '../components/Notice.jsx';
import { bigButton } from '../ui.js';
import Team from './app/Team.jsx';

const field = { display: 'block', width: '100%', height: 62, margin: '5px 0 14px', padding: '0 20px', border: 0, borderRadius: 10, background: '#FFFFFF', fontSize: 21, fontWeight: 600 };
const post = (path, body) => api(path, { method: 'POST', body });
const crewText = ({ size, leader }) => `${size === 1 ? 'You start this team' : `${size} of you so far`}. ${leader ? `${leader} leads` : 'The organiser tells you who leads'}. Leave glass, needles and anything that smells of chemicals, and call ${leader || 'the organiser'}.`;

// Opened by the QR code at the gate. The code is swapped for a ten minute pass at once, so there is time to type a name.
export default function Gate() {
  const { id } = useParams(), go = useNavigate();
  const { data, error } = useApi(`/events/${id}`); // only for the foundation's colour
  const key = `pass:${id}`;
  const [step, setStep] = useState('wait'); // wait, name, in, stop
  const [team, setTeam] = useState(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const enter = async body => { setTeam(await post(`/events/${id}/checkin`, { pass: sessionStorage.getItem(key), ...body })); setStep('in'); };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const token = new URLSearchParams(window.location.search).get('t');
        if (token) {
          window.history.replaceState(window.history.state, '', window.location.pathname);
          sessionStorage.setItem(key, (await post(`/events/${id}/scan`, { token })).pass);
        }
        if (!sessionStorage.getItem(key)) throw new Error('Scan the board at the gate to come in.');
        const { user } = await api('/me');
        if (user?.name) await enter(); else setStep('name');
      } catch (error) { setErr(error.message); setStep('stop'); }
    })();
  }, []);

  const submit = async e => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErr('');
    try { await enter({ name }); } catch (error) { setErr(error.message); }
    setBusy(false);
  };

  if (!data && !error) return <Notice dark />;
  return (
    <div style={{ ...brandVars(data?.event.org.colour), position: 'relative', height: '100dvh', maxWidth: 560, margin: '0 auto', overflow: 'hidden', containerType: 'size', background: 'var(--brand)', color: 'var(--on-brand)' }}>
      {step === 'in' && <Team name={team.name} here={team.here} team={team.team} task={team.task} crew={crewText(team)} onNext={() => go(`/app/day/${id}`)} />}
      {step !== 'in' && (
        <main style={{ height: '100%', overflowY: 'auto', padding: '30px 22px 24px', display: 'flex', flexDirection: 'column' }}>
          {step === 'wait' && <p role="status" style={{ margin: 'auto', fontSize: 22 }}>One moment.</p>}
          {step === 'stop' && (
            <div style={{ margin: 'auto 0' }}>
              <h1 style={{ fontSize: 46, lineHeight: '44px', letterSpacing: '-0.035em' }}>Not yet</h1>
              <p role="alert" style={{ margin: '14px 0 24px', fontSize: 21 }}>{err}</p>
              <Link to={`/events/${id}`} style={{ color: 'inherit', fontWeight: 700 }}>About this morning</Link>
            </div>
          )}
          {step === 'name' && (
            <form onSubmit={submit} className="up" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <h1 style={{ margin: '10px 0 24px', fontSize: 46, lineHeight: '44px', letterSpacing: '-0.035em' }}>You are here. What is your name?</h1>
              <label style={{ fontWeight: 600 }}>Your name<input value={name} onChange={e => { setName(e.target.value); setErr(''); }} autoComplete="given-name" maxLength="40" autoFocus style={field} /></label>
              <p>Have an account? <Link to={`/signin?next=${encodeURIComponent(`/gate/${id}`)}`} style={{ display: 'inline-block', padding: '10px 0', color: 'inherit', fontWeight: 700 }}>Sign in and keep your points</Link></p>
              <p role="alert" style={{ minHeight: 34, paddingTop: 4, fontSize: 17, fontWeight: 600, color: 'var(--brand-alert)' }}>{err}</p>
              <button type="submit" disabled={busy} style={{ ...bigButton, marginTop: 'auto', background: '#0E2A21', color: '#FFFFFF' }}>I am here</button>
            </form>
          )}
        </main>
      )}
    </div>
  );
}
