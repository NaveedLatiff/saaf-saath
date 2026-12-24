import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api.js';
import Notice from '../components/Notice.jsx';
import { alertText, button, card, DeskShell, field, h2, quiet } from '../components/Shell.jsx';
import { clock, dayMonth, weekday } from '../dates.js';
import { shrink } from '../shrink.js';
import { number } from '../ui.js';
import { useDesk } from '../useDesk.js';

const SOLD = ['Plastic', 'Paper, card', 'Metal'];

function Weights({ data, save }) {
  const old = m => data.weights.find(w => w.material === m);
  const [w, setW] = useState(() => Object.fromEntries([...SOLD, 'Landfill'].map(m => [m, { kg: old(m)?.kg || '', rate: old(m)?.rate || '' }])));
  const set = (m, k) => e => setW(o => ({ ...o, [m]: { ...o[m], [k]: e.target.value } }));
  const rs = SOLD.reduce((n, m) => n + w[m].kg * w[m].rate, 0);
  return (
    <form onSubmit={e => { e.preventDefault(); save('weights', 'PUT', { weights: Object.entries(w).map(([material, x]) => ({ material, kg: x.kg || 0, rate: x.rate || 0 })) }); }} style={card}>
      <h2 style={h2}>Weigh it</h2>
      {[...SOLD, 'Landfill'].map(m => (
        <div key={m} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
          <label style={{ fontWeight: 600 }}>{m === 'Landfill' ? 'On the truck, kg' : `${m}, kg`}<input type="number" min="0" step="any" value={w[m].kg} onChange={set(m, 'kg')} style={field} /></label>
          {m !== 'Landfill' && <label style={{ fontWeight: 600 }}>Rs for 1 kg<input type="number" min="0" step="any" value={w[m].rate} onChange={set(m, 'rate')} style={field} /></label>}
        </div>
      ))}
      <p className="n" style={{ margin: '16px 0' }}><b style={{ fontSize: 34, letterSpacing: '-0.025em' }}>Rs {number(rs)}</b> for the next gloves and bags</p>
      <button type="submit" style={quiet}>Save the weights</button>
    </form>
  );
}

// The organiser's page: who comes, the truck, the weights, and closing it.
export default function Run() {
  const { id } = useParams(), { data, setData, error } = useDesk(`/run/${id}`);
  const [err, setErr] = useState(''), [said, setSaid] = useState('');
  const camera = useRef(null), open = data?.event.status === 'open';
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => api(`/run/${id}`).then(d => setData(() => d), () => {}), 8000);
    return () => clearInterval(t);
  }, [open, id]);
  if (!data) return <Notice error={error} />;
  const { event, people } = data, first = event.hauler.name.split(' ')[0];
  const save = async (what, method = 'POST', body) => {
    setErr(''); setSaid('');
    try { const d = await api(`/run/${id}/${what}`, { method, body }); setData(() => d); setSaid(what === 'weights' ? 'The weights are saved.' : ''); } catch (e) { setErr(e.message); }
  };
  const picked = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    try {
      const r = await fetch(`/api/run/${id}/photo`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: await shrink(file) }), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setData(() => d);
    } catch (e2) { setErr(e2.message); }
  };
  const ready = data.todo.every(t => t.ok);
  const lead = `${weekday(event.startsAt)} ${dayMonth(event.startsAt)}, ${clock(event.startsAt)}. ${event.place}${event.spot && `, ${event.spot}`}.`;

  if (event.status === 'waiting') return <DeskShell title="The foundation has it" lead={`${event.name}. ${lead}`}><p style={{ ...card, maxWidth: 720, fontSize: 21, lineHeight: '31px' }}>They check the place, the permission and who takes the waste. After their yes it is on the map, and people can join.</p><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}><Link to={`/run/${id}/change`} style={quiet}>Change something</Link><Link to="/me" style={button}>My page</Link></div></DeskShell>;
  if (event.status === 'changes') return <DeskShell title="It needs a change" lead={`${event.name}. ${lead}`}><p style={{ ...card, maxWidth: 720, fontSize: 21, lineHeight: '31px', fontWeight: 600 }}>{event.note}</p><Link to={`/run/${id}/change`} style={{ ...button, marginTop: 20 }}>Change it</Link></DeskShell>;
  if (event.status === 'closed') return <DeskShell title={event.kg ? `${number(event.kg)} kilos are off the street` : 'It is done'} lead={`${event.name}. ${data.came} ${data.came === 1 ? 'person has' : 'people have'} their points.`}><Link to="/results" style={button}>See the results</Link></DeskShell>;

  const kilos = data.weights.reduce((n, w) => n + w.kg, 0), plant = event.kind === 'Plant';
  return (
    <DeskShell title={event.name} lead={lead} actions={<><Link to={`/events/${id}`} style={{ ...quiet, minHeight: 52, fontSize: 18 }}>What people see</Link><Link to={`/screen/${id}`} style={{ ...button, minHeight: 52, fontSize: 18 }}>Open the QR and big screen</Link></>}>
      {err && <p role="alert" style={alertText}>{err}</p>}
      {said && <p role="status" style={{ marginBottom: 12, fontWeight: 600, color: '#146237' }}>{said}</p>}
      <div className="kpis n">
        <div className="panel"><span>Here now</span><b>{data.came} of {event.capacity}</b><span>{people.length} on the list</span></div>
        <div className="panel"><span>{plant ? 'Trees' : 'Bags'}</span><b>{plant ? event.capacity : data.bags}</b><span>{plant ? 'one for each person' : 'counted by the teams'}</span></div>
        <div className="panel"><span>{plant ? 'Who waters them' : 'Who takes the waste'}</span><b>{first}</b><span>{event.hauler.here ? 'is here' : event.hauler.at ? `comes at ${clock(event.hauler.at)}` : event.hauler.kind}. <a href={`tel:${event.hauler.phone}`}>Call</a></span></div>
        <div className="panel"><span>{plant ? 'Still to do' : 'Weighed'}</span><b>{plant ? data.todo.filter(t => !t.ok).length : `${number(kilos)} kg`}</b><span>{data.todo.filter(t => t.ok).length} of {data.todo.length} things done</span></div>
      </div>
      <div className="desk-grid">
        <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
          <section className="panel">
            <h2>People ({people.length})</h2>
            <p style={{ fontSize: 16, color: '#3C5349' }}>Only you and the foundation see the numbers.</p>
            <div style={{ maxHeight: 460, overflow: 'auto', marginTop: 8 }}>
              <table className="t n" style={{ width: '100%', minWidth: 480 }}>
                <thead><tr><th scope="col">Name</th><th scope="col">State</th><th scope="col">Team</th><th scope="col">Phone</th></tr></thead>
                <tbody>{people.map((p, i) => <tr key={i}><th scope="row">{p.name}</th><td style={{ color: p.here ? '#146237' : undefined, fontWeight: p.here ? 700 : 400 }}>{p.here ? 'Here' : p.status === 'waiting' ? 'Waiting list' : 'Coming'}</td><td>{p.team || ''}</td><td>{p.phone && <a href={`tel:${p.phone}`}>{p.phone.replace('+92', '0')}</a>}</td></tr>)}</tbody>
              </table>
            </div>
          </section>
          {data.teams.length > 0 && <section className="panel" style={{ overflowX: 'auto' }}>
            <h2>Teams</h2>
            <table className="t n" style={{ width: '100%', minWidth: 480, marginTop: 8 }}>
              <thead><tr><th scope="col">Team</th><th scope="col">Leader</th><th scope="col">People</th><th scope="col">Bags</th></tr></thead>
              <tbody>{data.teams.map(t => <tr key={t.no}><th scope="row">{t.no}</th><td>{t.leader || 'No leader yet'}</td><td>{t.people}</td><td>{t.bags}</td></tr>)}</tbody>
            </table>
          </section>}
        </div>
        <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
          {!plant && (
            <button type="button" aria-pressed={event.hauler.here} onClick={() => save('truck', 'POST', { here: !event.hauler.here })} style={{ padding: '18px 22px 15px', border: 0, borderRadius: 10, textAlign: 'left', fontSize: 17, lineHeight: '23px', background: event.hauler.here ? '#1B7F47' : '#FBE3DD', color: event.hauler.here ? '#FFFFFF' : '#7A1F10' }}>
              <b style={{ display: 'block', fontSize: 21, lineHeight: '27px' }}>{event.hauler.here ? `${first} is here` : `${first} is due${event.hauler.at ? ` at ${clock(event.hauler.at)}` : ''}`}</b>{event.hauler.here ? 'Press again if that was a mistake' : 'Press when the truck arrives'}
            </button>
          )}
          <section className="panel">
            <h2>{ready ? 'Everything is in' : 'Before you close'}</h2>
            {data.todo.map(t => <p key={t.text} style={{ display: 'flex', gap: 12, padding: '10px 0 7px', borderBottom: '1px solid #DCE5E0' }}><b aria-label={t.ok ? 'Done' : 'Missing'} style={{ width: 20, color: t.ok ? '#1B7F47' : '#A32A16' }}>{t.ok ? '✓' : '!'}</b>{t.text}</p>)}
            <input ref={camera} type="file" accept="image/*" capture="environment" onChange={picked} aria-label="Photo of the truck" style={{ display: 'none' }} />
            <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
              {!plant && <button type="button" onClick={() => camera.current.click()} style={{ ...quiet, minHeight: 52, fontSize: 18 }}>{data.truckPhoto ? 'Truck photo again' : 'Photo of the truck'}</button>}
              <button type="button" onClick={() => { if (window.confirm('Close this event and give everybody their points? It cannot be opened again.')) save('close'); }} disabled={!ready} style={{ ...button, minHeight: 52, fontSize: 18, ...(!ready && { background: '#DCE5E0', color: '#4B6157' }) }}>Close and give the points</button>
            </div>
          </section>
          {!plant && <Weights data={data} save={save} />}
        </div>
      </div>
    </DeskShell>
  );
}
