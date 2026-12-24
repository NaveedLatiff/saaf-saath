import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import Notice from '../components/Notice.jsx';
import { alertText, button, DeskShell, quiet } from '../components/Shell.jsx';
import { clock, dayMonth, dayOf, monthOf } from '../dates.js';
import { number } from '../ui.js';
import { useDesk } from '../useDesk.js';

const STATUS = { waiting: ['Waiting for a yes', '#FFF1C2', '#5C4300'], changes: ['Needs a change', '#FBE3DD', '#7A1F10'], open: ['On the map', '#CFE8D7', '#0F4A29'] };
const tag = { display: 'inline-block', padding: '4px 11px', borderRadius: 10, fontSize: 15, lineHeight: '21px', fontWeight: 700, whiteSpace: 'nowrap' };
const small = { ...button, minHeight: 48, padding: '0 16px', borderRadius: 8, fontSize: 17 };
const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '12px 0 9px', borderTop: '1px solid #DCE5E0' };
const when = e => `${dayOf(e.startsAt)} ${monthOf(e.startsAt)}, ${clock(e.startsAt)}`;

// The dashboard of a volunteer, and of a person who runs events.
export default function Me() {
  const { data, setData, error } = useDesk('/my'), [err, setErr] = useState('');
  if (!data) return <Notice error={error} />;
  const leave = async e => {
    if (!window.confirm(`Give your place at ${e.name} to somebody else?`)) return;
    try { await api(`/events/${e.id}/answer`, { method: 'POST', body: { coming: false } }); setData(d => ({ ...d, events: d.events.filter(x => x.id !== e.id) })); } catch (x) { setErr(x.message); }
  };
  const next = data.events[0];
  return (
    <DeskShell title={`Hello, ${data.name.split(' ')[0]}`} lead={data.runs.length ? `You run ${data.runs.length} ${data.runs.length === 1 ? 'event' : 'events'}.` : 'Your events, points and trees.'}>
      {err && <p role="alert" style={alertText}>{err}</p>}
      {data.guest && <p style={{ marginBottom: 16 }}><Link to="/signin?new&next=/me" style={button}>Add an email, keep your points</Link></p>}
      <div className="kpis n">
        <div className="panel"><span>Points</span><b>{number(data.points)}</b><span><Link to="/league">See the league</Link></span></div>
        <div className="panel"><span>Events you came to</span><b>{data.came}</b><span>counted at the gate</span></div>
        <div className="panel"><span>Your level</span><b>{data.level}</b><span>{data.cert ? <Link to={`/c/${data.cert}`}>Open my certificate</Link> : 'Finish one event for a certificate'}</span></div>
        <div className="panel"><span>Next event</span><b>{next ? `${dayOf(next.startsAt)} ${monthOf(next.startsAt)}` : 'None'}</b><span>{next ? next.name : <Link to="/events">Find an event</Link>}</span></div>
      </div>

      {data.runs.length > 0 && <section className="panel" style={{ marginTop: 16, overflowX: 'auto' }}>
        <h2>Events you run</h2>
        <table className="t n" style={{ width: '100%', minWidth: 760, marginTop: 8 }}>
          <thead><tr><th scope="col">Date</th><th scope="col">Event</th><th scope="col">Place</th><th scope="col" style={{ width: '20%' }}>People</th><th scope="col">State</th><td /></tr></thead>
          <tbody>{data.runs.map(e => (
            <tr key={e.id}>
              <td style={{ whiteSpace: 'nowrap' }}>{when(e)}</td><th scope="row">{e.name}</th><td>{e.place}</td>
              <td>{e.coming} of {e.capacity}<span className="meter" style={{ marginTop: 5 }}><span style={{ width: `${Math.min(100, e.coming / e.capacity * 100)}%` }} /></span></td>
              <td><span style={{ ...tag, background: STATUS[e.status][1], color: STATUS[e.status][2] }}>{STATUS[e.status][0]}</span></td>
              <td><Link to={`/run/${e.id}`} style={small}>{e.status === 'open' ? 'Manage' : 'Open'}</Link></td>
            </tr>
          ))}</tbody>
        </table>
      </section>}

      <div className="desk-grid">
        <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
          <section className="panel">
            <h2 style={{ marginBottom: 12 }}>Events you are coming to</h2>
            {data.events.map(e => (
              <div key={e.id} style={row}>
                <span style={{ flex: '1 1 220px' }}><Link to={`/events/${e.id}`} style={{ fontWeight: 700 }}>{e.name}</Link><br />{when(e)}, {e.place}{e.status === 'waiting' && ', waiting list'}</span>
                {e.here ? <Link to={`/app/day/${e.id}`} style={small}>{e.done ? 'My photos' : 'Go on with the work'}</Link> : <button type="button" onClick={() => leave(e)} style={{ ...small, background: '#E3EBE6', color: '#0E2A21' }}>I cannot come</button>}
              </div>
            ))}
            {!data.events.length && <p style={{ marginBottom: 14 }}>Nothing yet. Find a place near you.</p>}
            <Link to="/events" style={{ ...quiet, ...small, marginTop: 12, background: '#E3EBE6', color: '#0E2A21' }}>Find an event</Link>
          </section>
          {data.due.length > 0 && <section className="panel">
            <h2 style={{ marginBottom: 12 }}>Tree photos to send ({data.due.length})</h2>
            {data.due.map(t => <div key={t.tag} style={row}><span style={{ flex: '1 1 220px' }}><b>Tree {t.tag}</b><br />{t.place}, day {t.day}</span><Link to={`/t/${t.tag}`} style={small}>Send the photo</Link></div>)}
          </section>}
          {!data.runs.length && <section className="panel"><h2>Run your own event</h2><p style={{ margin: '6px 0 14px' }}>You know a place that needs a morning? Answer four questions.</p><Link to="/new" style={small}>Start an event</Link></section>}
        </div>
        <div style={{ display: 'grid', gap: 16, minWidth: 0 }}>
          <section className="panel">
            <h2 style={{ marginBottom: 12 }}>Messages</h2>
            {data.news.map((m, i) => <p key={i} style={{ padding: '12px 0 9px', borderTop: '1px solid #DCE5E0', fontSize: 17, lineHeight: '24px' }}>{m.text}<br /><span style={{ fontSize: 15, color: '#3C5349' }}>{dayMonth(m.at)}</span></p>)}
            {!data.news.length && <p>No messages yet.</p>}
          </section>
          {data.tree && <section className="panel"><h2>My tree</h2><p style={{ margin: '6px 0 14px' }}>{data.tree.days} days old. {data.tree.home} waters it.</p><Link to={`/t/${data.tree.tag}`} style={{ ...small, background: '#E3EBE6', color: '#0E2A21' }}>See tree {data.tree.tag}</Link></section>}
        </div>
      </div>
    </DeskShell>
  );
}
