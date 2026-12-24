import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, useApi } from '../../api.js';
import { brandVars } from '../../brand.js';
import Notice from '../../components/Notice.jsx';
import { shrink } from '../../shrink.js';
import After from './After.jsx';
import Bags from './Bags.jsx';
import Before from './Before.jsx';
import Done from './Done.jsx';

const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(n => n.toString(16).padStart(2, '0')).join('');

// After the gate: before photo, one tap per bag, after photo, points.
export default function Sunday() {
  const { id } = useParams(), go = useNavigate(), key = `bags:${id}`;
  const { data, error } = useApi(`/events/${id}`);
  const { data: day, setData, error: dayError } = useApi(`/events/${id}/day`);
  const [toAfter, setToAfter] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // Taps wait on the phone until the server has them.
  const [waiting, setWaiting] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } });
  const queue = useRef(waiting), sending = useRef(false), camera = useRef(null);
  const keep = list => { queue.current = list; localStorage.setItem(key, JSON.stringify(list)); setWaiting(list); };
  const send = async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      while (queue.current.length) {
        const [first] = queue.current;
        try { const next = await api(`/events/${id}/bags`, { method: 'POST', body: { id: first } }); setData(() => next); setErr(''); } catch (e) {
          if (![400, 409].includes(e.status)) { setErr(e.status ? e.message : 'No signal. Your bags are saved on this phone.'); break; }
        }
        keep(queue.current.filter(x => x !== first));
      }
    } finally { sending.current = false; }
  };
  useEffect(() => { send(); const t = setInterval(send, 5000); return () => clearInterval(t); }, []);

  if (error || dayError) return <Notice error={error || dayError} dark />;
  if (!data || !day) return <Notice dark />;
  const count = day.bags + waiting.length, url = p => `/api/events/${id}/photos/${p}`;
  const step = day.done ? 'done' : !day.before ? 'before' : toAfter || day.after ? 'after' : 'bags';

  const picked = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || busy) return;
    setBusy(true); setErr('');
    try {
      if (step === 'after') { await send(); if (queue.current.length) throw new Error('No signal. Try again in a moment.'); }
      const res = await fetch(`/api/events/${id}/photos?kind=${step}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: await shrink(file) });
      const next = await res.json();
      if (!res.ok) throw new Error(next.error);
      if (step === 'after') { const last = await api(`/events/${id}/finish`, { method: 'POST' }); setFresh(true); setData(() => last); } else setData(() => next);
    } catch (e2) { setErr(e2.message || 'We could not send that photo.'); }
    setBusy(false);
  };
  const share = async () => {
    const link = `${window.location.origin}/events/${id}`, text = `${day.bags} bags lifted at ${data.event.name}. ${link}`;
    try { if (navigator.share) await navigator.share({ text }); else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); } catch { /* they closed the share sheet */ }
  };
  const shoot = () => camera.current.click();

  return (
    <div style={{ ...brandVars(data.event.org.colour), position: 'relative', height: '100dvh', maxWidth: 560, margin: '0 auto', overflow: 'hidden', containerType: 'size', background: '#0E2A21', color: '#FFFFFF', fontSize: 18, lineHeight: '26px' }}>
      {step !== 'done' && <img src={day.before ? url(day.before) : '/img/t0.webp'} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
      {step === 'before' && <Before onShoot={shoot} />}
      {step === 'bags' && <Bags count={count} goal={day.goal} early onBag={() => { keep([...queue.current, newId()]); send(); }} onNext={() => setToAfter(true)} />}
      {step === 'after' && <After onShoot={shoot} before={url(day.before)} />}
      {step === 'done' && <Done reveal={fresh} points={day.points} bags={day.bags} came={day.came} before={url(day.before)} after={url(day.after)} onShare={share} onMap={() => go('/me')} />}
      <input ref={camera} type="file" accept="image/*" capture="environment" onChange={picked} aria-label="Photo" style={{ display: 'none' }} />
      {(busy || err) && <p role="alert" style={{ position: 'absolute', left: 22, right: 22, top: 170, padding: '12px 16px', borderRadius: 16, background: err ? '#B93421' : '#0E2A21', fontWeight: 600 }}>{err || 'Sending your photo.'}</p>}
    </div>
  );
}
