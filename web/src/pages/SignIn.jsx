import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api } from '../api.js';
import Leaf from '../components/Leaf.jsx';
import { count } from '../ui.js';

const field = { display: 'block', width: '100%', height: 64, marginTop: 6, padding: '0 20px', border: '2px solid #0E2A21', borderRadius: 10, background: '#FFFFFF', fontSize: 20, fontWeight: 600 };
const main = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 66, paddingTop: 0, border: 0, borderRadius: 10, background: '#FFCE1B', color: '#0E2A21', fontSize: 22, fontWeight: 700, letterSpacing: '-0.015em', textDecoration: 'none' };
const quiet = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, width: '100%', minHeight: 60, paddingTop: 2, border: '2px solid #DCE5E0', borderRadius: 10, background: '#FFFFFF', fontSize: 19, fontWeight: 700 };
const words = { minHeight: 44, padding: 0, border: 0, background: 'none', fontSize: 19, fontWeight: 700, marginLeft: 6, textDecoration: 'underline', textUnderlineOffset: 4 };

const GoogleMark = () => (
  <svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 32 47 24.6z" />
    <path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.8 24c0-1.6.3-3.1.8-4.6l-8-6.2A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.2z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

const TITLE = { in: 'Sign in', up: 'Make your account', org: 'Bring your organisation', asked: 'We will call you' };
const TEXT = {
  in: 'With your email and your password.',
  up: 'Your name, your email and a password. That is all.',
  org: 'We check that you are real before your events can go on the map.',
  asked: 'A person checks each organisation before it can open events. We call within two working days.',
};

export default function SignIn() {
  const [params] = useSearchParams();
  const go = useNavigate();
  const [step, setStep] = useState(params.has('new') ? 'up' : 'in'); // in, up, org, asked, hello
  const [me, setMe] = useState(null); // somebody signed in, or a guest who came through the gate with a name only
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [org, setOrg] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const type = set => e => { set(e.target.value); setErr(''); };
  const to = next => { setErr(''); setNote(''); setPassword(''); setStep(next); };

  // Only our own pages, never another website.
  const wanted = params.get('next') || '';
  const back = /^\/((events|gate)\/\d+|app(\/(day\/\d+|[a-z]+))?|new|me|t\/\w+|run\/\d+(\/change)?)$/.test(wanted) && wanted, desk = /^\/desk(\/[a-z]+)?$/.test(wanted) || /^\/screen\/\d+$/.test(wanted) ? wanted : '/desk';
  const enter = who => { setMe(who); if (back) go(back, { replace: true }); else setStep('hello'); };
  useEffect(() => {
    api('/me').then(who => {
      if (who.user?.guest) { setMe(who); setName(who.user.name); setStep('up'); } else if (who.user) enter(who);
    }, () => {});
  }, []);

  // An admin opens the dashboard, a viewer only the report.
  const board = me?.orgs.find(o => o.role === 'admin'), reader = !board && me?.orgs.find(o => o.role === 'viewer');
  const hello = step === 'hello', signing = step === 'in' || step === 'up';
  const text = hello
    ? (reader ? `${reader.name}. You can read the report.` : !board ? 'You are signed in.' : `${board.name}. ${board.waiting ? `${count(board.waiting)} ${board.waiting === 1 ? 'event is' : 'events are'} waiting for your yes.` : 'Nothing is waiting for you.'}`)
    : step === 'up' && me?.user?.guest ? 'Add an email and a password, and you keep the points you have.' : TEXT[step];

  const submit = async e => {
    e.preventDefault();
    if (busy || hello || step === 'asked') return;
    setBusy(true); setErr(''); setNote('');
    try {
      if (step === 'org') { await api('/asks', { method: 'POST', body: { org, phone } }); to('asked'); }
      else if (step === 'up') { await api('/auth/signup', { method: 'POST', body: { name, email, password } }); to('in'); setNote('Your account is ready. Sign in with the same email and password.'); }
      else enter(await api('/auth/login', { method: 'POST', body: { email, password } }));
    } catch (error) { setErr(error.message); }
    setBusy(false);
  };
  const signOut = async () => {
    try { await api('/auth/out', { method: 'POST' }); setMe(null); setName(''); to('in'); } catch (error) { setErr(error.message); }
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#FFFFFF', color: '#0E2A21' }}>
      <main style={{ display: 'flex', flexWrap: 'wrap-reverse', minHeight: 900 }}>
        <section style={{ flex: '1 1 460px', minWidth: 0, padding: '34px clamp(20px, 5vw, 80px) 60px', display: 'flex', flexDirection: 'column' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#0E2A21', fontSize: 24, fontWeight: 700, letterSpacing: '-0.025em', textDecoration: 'none' }}>
            <Leaf size={30} vein="#0E2A21" />
            Saaf Saath
          </Link>
          <form onSubmit={submit} style={{ margin: 'auto 0', padding: '40px 0', width: '100%', maxWidth: 500 }}>
            <h1 style={{ fontSize: 'clamp(50px, 5.6vw, 80px)', lineHeight: .94, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{hello ? `Hello, ${me.user.first || 'friend'}` : TITLE[step]}</h1>
            <p style={{ margin: '16px 0 26px' }}>{text}</p>
            <div style={{ display: 'grid', gap: 14 }}>
              {step === 'up' && <label style={{ fontWeight: 600 }}>Your name<input value={name} onChange={type(setName)} autoComplete="name" maxLength="40" required style={field} /></label>}
              {signing && (
                <>
                  <label style={{ fontWeight: 600 }}>Email<input type="email" value={email} onChange={type(setEmail)} autoComplete="email" maxLength="200" required style={field} /></label>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <label htmlFor="password" style={{ fontWeight: 600 }}>{step === 'up' ? 'Password, 8 letters or more' : 'Password'}</label>
                      <button type="button" onClick={() => setShow(!show)} aria-pressed={show} style={{ ...words, fontSize: 17 }}>{show ? 'Hide' : 'Show'}</button>
                    </div>
                    <input id="password" key={step} type={show ? 'text' : 'password'} value={password} onChange={type(setPassword)} autoComplete={step === 'up' ? 'new-password' : 'current-password'} minLength={step === 'up' ? 8 : undefined} maxLength="200" required style={{ ...field, marginTop: 0 }} />
                  </div>
                </>
              )}
              {step === 'org' && (
                <>
                  <label style={{ fontWeight: 600 }}>Organisation<input value={org} onChange={type(setOrg)} autoComplete="organization" style={field} /></label>
                  <label style={{ fontWeight: 600 }}>Mobile number<input value={phone} onChange={type(setPhone)} inputMode="tel" autoComplete="tel" placeholder="0300 555 0143" className="n" style={field} /></label>
                </>
              )}
            </div>
            {note && <p role="status" style={{ paddingTop: 10, fontSize: 17, lineHeight: '25px', fontWeight: 600, color: '#1B7F47' }}>{note}</p>}
            <p role="alert" style={{ minHeight: 34, padding: '6px 0 4px', fontSize: 17, lineHeight: '24px', fontWeight: 600, color: '#A32A16' }}>{err}</p>
            {!hello && step !== 'asked' && <button type="submit" disabled={busy} style={main}>{step === 'org' ? 'Ask for an account' : step === 'up' ? 'Make my account' : 'Sign in'}</button>}
            {signing && (
              <>
                <p style={{ margin: '14px 0', textAlign: 'center', fontSize: 17 }}>or</p>
                {/* Only a button for now. It needs a Google account for the app before it can work. */}
                <button type="button" onClick={() => { setErr(''); setNote('Google sign in is not open yet. Use your email and a password.'); }} style={quiet}><GoogleMark />Continue with Google</button>
              </>
            )}
            {hello && <Link to={board ? desk : reader ? '/desk/report' : '/me'} style={main}>{board ? 'Open the dashboard' : reader ? 'Open the report' : 'Open my page'}</Link>}
          </form>
          {hello && <p>Not you?{' '}<button type="button" onClick={signOut} style={words}>Sign out</button></p>}
          {!hello && <p>{step === 'in' ? 'New here?' : 'Already with us?'}{' '}<button type="button" onClick={() => to(step === 'in' ? 'up' : 'in')} style={words}>{step === 'in' ? 'Make an account' : 'Sign in'}</button></p>}
          {signing && <p>A foundation or a school?{' '}<button type="button" onClick={() => to('org')} style={words}>Bring your organisation</button></p>}
        </section>
        <div style={{ position: 'relative', flex: '1.2 1 460px', minHeight: 340 }}>
          <img src="/img/e0.webp" alt="The school wall at sunset, the evening before a cleanup" draggable="false" style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 64%' }} />
        </div>
      </main>
    </div>
  );
}
