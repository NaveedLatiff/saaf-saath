import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, useApi } from '../api.js';
import City from '../components/City.jsx';
import Notice from '../components/Notice.jsx';
import { alertText, button, DeskShell, field, quiet } from '../components/Shell.jsx';
import { clock, isoDay } from '../dates.js';
import { useDesk } from '../useDesk.js';

const KINDS = [['Clean', 'Lift the garbage and take it away', 't0', '50% 72%'], ['Plant', 'Only as many trees as have a home', 's2', '50% 38%'], ['Sort', 'Separate it so the kabari pays', 'g1', '40% 76%']];
const HAUL = [['Town truck', 'Ask on 1128 and write the driver here'], ['Private pickup', 'You pay, from the event budget'], ['Kabari only', 'For sorted plastic, paper and metal']];
const label = { display: 'block', fontWeight: 600 }, two = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 };
const hhmm = at => new Date(at + 5 * 36e5).toISOString().slice(11, 16);
const EMPTY = { kind: 'Clean', name: '', place: '', spot: '', mapX: null, mapY: null, day: '', time: '08:00', capacity: 60, haulerKind: '', haulerName: '', haulerPhone: '', haulerTime: '', permission: '', safety: '', bring: '', supplies: '', org: '' };

function Form({ old, id }) {
  const go = useNavigate(), { data: list } = useApi('/orgs');
  const [v, setV] = useState(() => (old ? { ...EMPTY, ...old, day: isoDay(old.startsAt), time: hhmm(old.startsAt), haulerKind: old.hauler.kind, haulerName: old.hauler.name, haulerPhone: old.hauler.phone.replace('+92', '0'), haulerTime: old.hauler.at ? hhmm(old.hauler.at) : '' } : EMPTY));
  const [step, setStep] = useState(0), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const set = (k, x) => { setV(o => ({ ...o, [k]: x })); setErr(''); };
  const input = (k, text, more) => <label style={label}>{text}<input value={v[k]} onChange={e => set(k, e.target.value)} style={field} {...more} /></label>;
  const plant = v.kind === 'Plant', kind = KINDS.find(k => k[0] === v.kind);
  const missing = [
    () => !v.name.trim() && 'Give it a name, like Clear the school wall.',
    () => (v.mapX === null ? 'Press the place on the map.' : !v.place.trim() && 'Write the area.'),
    () => !(v.day && v.time) && 'Choose the day and the time.',
    () => (!plant && !v.haulerKind ? 'Choose who takes the waste away.' : (!v.haulerName.trim() || !v.haulerPhone.trim()) ? 'Write the name and the number.' : (!v.permission.trim() || !v.safety.trim()) && 'Write who said yes, and what can hurt somebody.'),
  ];
  const next = async e => {
    e.preventDefault();
    const no = missing[step]();
    if (no) return setErr(no);
    if (step < 3) { setStep(step + 1); window.scrollTo(0, 0); return; }
    if (busy) return;
    setBusy(true);
    try { const r = await api(id ? `/run/${id}` : '/events', { method: id ? 'PUT' : 'POST', body: v }); go(`/run/${r.id}`, { replace: true }); } catch (error) { setErr(error.message); setBusy(false); }
  };
  const title = ['What needs doing?', 'Where is it?', 'When, and how many?', plant ? 'Who waters them?' : 'Who takes the waste away?'][step];
  const lead = [null, 'Press the map where people should meet.', 'It takes three hours.', plant ? 'A school, a shop or a mosque that promised. No home, no tree.' : 'Nobody can join until a person is named here. A pile by the road is not a cleanup.'][step];
  return (
    <DeskShell title={title} lead={lead || 'Four questions, then the foundation says yes.'} narrow>
      <form onSubmit={next} className="panel" style={{ display: 'grid', gap: 18 }}>
        <div role="img" aria-label={`Question ${step + 1} of 4`} style={{ display: 'flex', gap: 6 }}>{[0, 1, 2, 3].map(i => <span key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i <= step ? '#0E2A21' : '#DCE5E0' }} />)}</div>
        {step === 0 && <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
            {KINDS.map(([k, text, img, pos]) => <button key={k} type="button" aria-pressed={v.kind === k} onClick={() => set('kind', k)} style={{ position: 'relative', height: 220, padding: 0, border: `5px solid ${v.kind === k ? '#FFCE1B' : '#FFFFFF'}`, borderRadius: 14, overflow: 'hidden', background: '#0E2A21', color: '#FFFFFF', textAlign: 'left' }}>
              <img src={`/img/${img}.webp`} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos }} />
              <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,28,21,0) 25%, rgba(8,28,21,.92))' }} />
              <span style={{ position: 'absolute', left: 18, right: 14, bottom: 14, fontSize: 17, lineHeight: '23px' }}><b style={{ display: 'block', fontSize: 30, lineHeight: '34px', letterSpacing: '-0.025em' }}>{k}</b>{text}</span>
            </button>)}
          </div>
          {input('name', 'Name of the event', { maxLength: 60, placeholder: 'Clear the school wall' })}
          {list?.orgs.length > 1 && !id && <label style={label}>Foundation<select value={v.org} onChange={e => set('org', e.target.value)} style={field}>{list.orgs.map(o => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select></label>}
        </>}
        {step === 1 && <>
          <div style={{ position: 'relative', height: 420, borderRadius: 14, overflow: 'hidden', cursor: 'crosshair' }}><City pins={v.mapX === null ? [] : [{ id: 1, name: 'Your spot', x: v.mapX, y: v.mapY, n: 1, of: 1, img: `/img/${kind[2]}.webp`, pos: kind[3] }]} sel={1} onSpot={(x, y) => setV(o => ({ ...o, mapX: Math.round(x), mapY: Math.round(y) }))} fx={v.mapX ?? undefined} fy={v.mapY ?? undefined} zoom={1.1} /></div>
          <div style={two}>{input('place', 'Area', { maxLength: 60, placeholder: 'Nazimabad No. 3' })}{input('spot', 'How would you tell a friend?', { maxLength: 80, placeholder: 'behind the girls school' })}</div>
        </>}
        {step === 2 && <>
          <div style={two}>{input('day', 'Day', { type: 'date', min: isoDay(Date.now()) })}{input('time', 'Time', { type: 'time' })}{input('capacity', plant ? 'Trees, one for each person' : 'People', { type: 'number', min: 5, max: 200, inputMode: 'numeric' })}</div>
          <div style={two}>{input('bring', 'What do people bring?', { maxLength: 160, placeholder: 'A full bottle of water and a cap' })}{input('supplies', 'What is already there?', { maxLength: 160, placeholder: 'Gloves, bags and a first aid box' })}</div>
        </>}
        {step === 3 && <>
          {!plant && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>{HAUL.map(([k, text]) => <button key={k} type="button" aria-pressed={v.haulerKind === k} onClick={() => set('haulerKind', k)} style={{ padding: '20px 20px 17px', border: 0, borderRadius: 14, background: v.haulerKind === k ? '#FFCE1B' : '#E3EBE6', textAlign: 'left', fontSize: 17, lineHeight: '23px' }}><b style={{ display: 'block', fontSize: 23, lineHeight: '28px', letterSpacing: '-0.015em' }}>{k}</b>{text}</button>)}</div>}
          <div style={two}>{input('haulerName', plant ? 'Who promised to water them' : 'Name of the person', { maxLength: 60 })}{input('haulerPhone', 'Their number', { inputMode: 'tel', placeholder: '0300 555 0143' })}{!plant && input('haulerTime', 'When do they come?', { type: 'time' })}</div>
          <div style={two}>{input('permission', 'Who said yes to this place?', { maxLength: 120, placeholder: 'Letter from the town office' })}{input('safety', 'What can hurt somebody there?', { maxLength: 160, placeholder: 'Broken glass by the gate, we rope it off' })}</div>
          <p style={{ fontWeight: 600 }}>{v.name}. {v.place}, {v.day && v.time && `${v.day.split('-').reverse().join('/')} at ${clock(Date.parse(`${v.day}T${v.time}:00+05:00`))}`}, {v.capacity} {plant ? 'trees' : 'people'}.</p>
        </>}
        <p role="alert" style={alertText}>{err}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {step > 0 && <button type="button" onClick={() => { setStep(step - 1); setErr(''); }} style={quiet}>Back</button>}
          <button type="submit" disabled={busy} style={{ ...button, flex: '1 1 240px' }}>{step < 3 ? 'Next' : 'Ask the foundation for a yes'}</button>
        </div>
      </form>
    </DeskShell>
  );
}

function Change({ id }) {
  const { data, error } = useDesk(`/run/${id}`);
  return data ? <Form old={data.event} id={id} /> : <Notice error={error} />;
}
// Four questions. The event goes on the map after the foundation says yes.
export default function NewEvent() {
  const { id } = useParams(), go = useNavigate();
  const [ok, setOk] = useState(false);
  useEffect(() => { api('/me').then(d => (d.user && !d.user.guest ? setOk(true) : go('/signin?new&next=/new', { replace: true })), () => setOk(true)); }, []);
  if (id) return <Change id={id} />;
  return ok ? <Form /> : <Notice />;
}
