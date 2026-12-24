import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api.js';
import DeskHeader from '../../components/DeskHeader.jsx';
import Notice from '../../components/Notice.jsx';
import { clock, dayMonth, dayOf, monthOf, weekday } from '../../dates.js';
import { number } from '../../ui.js';
import { useDesk } from '../../useDesk.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STATE = { waiting: ['Needs your yes', '#FFF1C2', '#5C4300'], missing: ['Not ready', '#FBE3DD', '#7A1F10'], changes: ['Being changed', '#FFF1C2', '#5C4300'], open: ['On the map', '#CFE8D7', '#0F4A29'] };

function Months({ year }) {
  const most = Math.max(...year.months), step = [10, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000, 10000].find(s => most / s <= 4) || 25000;
  const top = Math.max(step, Math.ceil(most / step) * step), lines = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  return (
    <section className="panel" style={{ paddingBottom: 48 }}>
      <h2>Kilos lifted each month, {year.year}</h2>
      <div className="chart n">
        {lines.map(v => <div key={v} className="line" style={{ bottom: `${v / top * 100}%` }}><span>{number(v)}</span></div>)}
        {year.months.map((kg, i) => (
          <button key={i} type="button" aria-label={`${MONTHS[i]}, ${kg} kg`}>
            {kg > 0 && <i style={{ height: `${kg / top * 100}%` }} />}
            <small style={{ bottom: `calc(${kg / top * 100}% + 8px)` }}>{MONTHS[i]}: {number(kg)} kg</small>
            <em>{MONTHS[i].slice(0, 3)}</em>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function DeskToday() {
  const { data, error } = useDesk('/desk/today');
  const [done, setDone] = useState({});
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState('');
  if (!data) return <Notice error={error} />;

  const { next, jobs, year, stats, coming } = data, left = jobs.filter((_, i) => !done[i]).length;
  const act = async (job, i) => {
    setErr(''); setBusy(i);
    try {
      await api(job.type === 'trees' ? '/desk/trees/remind' : `/desk/events/${job.id}/${job.type}`, { method: 'POST' });
      setDone(d => ({ ...d, [i]: true }));
    } catch (e) { setErr(e.message); }
    setBusy(null);
  };
  const alive = stats.trees - stats.died - stats.late;

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 18, lineHeight: '26px', overflowX: 'clip', background: '#F2F5F3', color: '#0E2A21' }}>
      <DeskHeader org={data.org} />
      <main style={{ padding: '32px var(--side) 60px' }}>
        <h1 style={{ fontSize: 36, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.035em' }}>Dashboard</h1>
        <p style={{ margin: '4px 0 22px', color: '#3C5349' }}>{weekday(Date.now())}, {dayMonth(Date.now())}. {left ? `${left} ${left === 1 ? 'thing is' : 'things are'} waiting for you.` : 'Nothing is waiting for you.'}</p>

        <div className="kpis n">
          <Link to="/desk/report" className="panel" style={{ textDecoration: 'none' }}><span>Garbage lifted in {year.year}</span><b>{number(year.kg)} kg</b><span>in {stats.cleanups} cleanups</span></Link>
          <Link to="/desk/people" className="panel" style={{ textDecoration: 'none' }}><span>People who came</span><b>{number(stats.came)}</b><span>counted at the gate</span></Link>
          <Link to="/desk/trees" className="panel" style={{ textDecoration: 'none' }}><span>Trees alive</span><b>{alive} of {stats.trees}</b><span>{stats.late} photos late, {stats.died} died</span></Link>
          <Link to="/desk/events" className="panel" style={{ textDecoration: 'none' }}><span>Events on the map</span><b>{stats.open}</b><span>{next ? `next on ${dayMonth(next.startsAt)}` : 'none is planned'}</span></Link>
        </div>

        <div className="desk-grid">
          <Months year={year} />
          <section className="panel">
            <h2>Waiting for you{left > 0 && ` (${left})`}</h2>
            {err && <p role="alert" style={{ marginTop: 8, fontWeight: 600, color: '#A32A16' }}>{err}</p>}
            {!jobs.length && <p style={{ marginTop: 12 }}>Nothing. Well done.</p>}
            {jobs.map((j, i) => (
              <div key={i} style={{ padding: '14px 0', borderTop: i ? '1px solid #DCE5E0' : 0 }}>
                <b style={{ display: 'block', lineHeight: '24px' }}>{j.title}</b>
                <p style={{ margin: '2px 0 10px', fontSize: 16, lineHeight: '22px', color: '#3C5349' }}>{j.text}</p>
                {done[i] ? <b role="status" style={{ color: '#146237' }}>✓ {j.done}</b>
                  : <button type="button" disabled={busy === i} onClick={() => act(j, i)} style={{ minHeight: 48, padding: '0 16px', border: 0, borderRadius: 8, background: 'var(--brand)', color: 'var(--on-brand)', fontSize: 17, fontWeight: 700 }}>{j.button}</button>}
              </div>
            ))}
          </section>
        </div>

        <section className="panel" style={{ marginTop: 16, overflowX: 'auto' }}>
          <h2>Coming events</h2>
          {!coming.length && <p style={{ marginTop: 12 }}>No events yet. Press New event to start one.</p>}
          {coming.length > 0 && <table className="t n" style={{ width: '100%', minWidth: 760, marginTop: 8 }}>
            <thead><tr><th scope="col">Date</th><th scope="col">Event</th><th scope="col">Place</th><th scope="col" style={{ width: '24%' }}>People</th><th scope="col">State</th></tr></thead>
            <tbody>
              {coming.map(e => (
                <tr key={e.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{dayOf(e.startsAt)} {monthOf(e.startsAt)}, {clock(e.startsAt)}</td>
                  <th scope="row">{e.state === 'open' ? <Link to={`/run/${e.id}`}>{e.name}</Link> : e.name}</th>
                  <td>{e.place}</td>
                  <td>{e.coming} of {e.capacity}<span className="meter" style={{ marginTop: 5 }}><span style={{ width: `${Math.min(100, e.coming / e.capacity * 100)}%` }} /></span></td>
                  <td><span style={{ display: 'inline-block', padding: '4px 11px', borderRadius: 10, fontSize: 15, lineHeight: '21px', fontWeight: 700, whiteSpace: 'nowrap', background: STATE[e.state][1], color: STATE[e.state][2] }}>{STATE[e.state][0]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>}
        </section>
      </main>
    </div>
  );
}
