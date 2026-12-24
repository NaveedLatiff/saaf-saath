import { useState } from 'react';
import { Link } from 'react-router';
import DeskHeader from '../../components/DeskHeader.jsx';
import Notice from '../../components/Notice.jsx';
import { api } from '../../api.js';
import { clock, dayMonth, dayOf, monthOf } from '../../dates.js';
import { ALT, photo } from '../../ui.js';
import { useDesk } from '../../useDesk.js';

const STATE = {
  waiting: ['Waiting for your yes', '#5C4300'],
  missing: ['Not ready', '#A32A16'],
  changes: ['You asked for a change', '#5C4300'],
  open: ['On the map', '#146237'],
};

export default function DeskEvents() {
  const { data, setData, error } = useDesk('/desk/events');
  const [sel, setSel] = useState(null);
  const [err, setErr] = useState('');
  if (!data) return <Notice error={error} />;
  const { events } = data, event = events.find(e => e.id === sel) || events[0];
  if (!event) return <><DeskHeader org={data.org} /><Notice error={{ message: 'No events yet. Press New event to start one.' }} /></>;

  const ready = event.state === 'waiting', shut = event.state === 'open' || event.state === 'changes';
  const act = async what => {
    setErr('');
    try {
      const { event: now } = await api(`/desk/events/${event.id}/${what}`, { method: 'POST' });
      setSel(now.id);
      setData(d => ({ ...d, events: d.events.map(e => (e.id === now.id ? now : e)) }));
    } catch (e) { setErr(e.message); }
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#F2F5F3', color: '#0E2A21' }}>
      <DeskHeader org={data.org} />
      <main style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 20, padding: '32px var(--side) 60px' }}>
        <section style={{ flex: '1 1 320px', minWidth: 0 }}>
          <h1 style={{ fontSize: 36, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>Events</h1>
          <div className="n" style={{ marginTop: 22, display: 'grid', gap: 8 }}>
            {events.map(e => (
              <button key={e.id} type="button" onClick={() => { setSel(e.id); setErr(''); }} aria-pressed={e === event} style={{ padding: '16px 18px 13px', border: 0, borderRadius: 10, boxShadow: 'inset 0 0 0 1px #DCE5E0', background: e === event ? 'var(--brand)' : '#FFFFFF', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 16 }}>
                <b style={{ flex: 'none', width: 54, fontSize: 38, lineHeight: '34px', letterSpacing: '-0.035em' }}>
                  {dayOf(e.startsAt)}
                  <span style={{ display: 'block', fontSize: 15, lineHeight: '19px', letterSpacing: 0, fontWeight: 600 }}>{monthOf(e.startsAt)}</span>
                </b>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: 20, lineHeight: '24px', letterSpacing: '-0.015em' }}>{e.name}</b>
                  <span style={{ fontSize: 16, lineHeight: '22px', fontWeight: 600, color: STATE[e.state][1] }}>{STATE[e.state][0]}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="panel" style={{ flex: '2.2 1 520px', minWidth: 0, padding: 0, overflow: 'hidden' }}>
          <div style={{ position: 'relative', height: 230, color: '#FFFFFF', background: '#0E2A21' }}>
            <img src={photo(event)} alt={ALT[event.kind]} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: event.imagePos }} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(8,28,21,.05) 10%, rgba(8,28,21,.92))' }} />
            <h2 style={{ position: 'absolute', left: 36, right: 30, bottom: 28, fontSize: 40, lineHeight: '42px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{event.name}</h2>
          </div>
          <div style={{ padding: '30px 36px 44px' }}>
            <p className="n" style={{ fontSize: 24, lineHeight: '34px', fontWeight: 600, letterSpacing: '-0.015em' }}>{dayMonth(event.startsAt)}. {event.place}, {clock(event.startsAt)}, {event.capacity} people. {event.organiser} runs it.</p>
            <div style={{ marginTop: 20 }}>
              {event.checks.map((c, i) => (
                <div key={i} style={{ padding: '16px 0 13px', borderTop: '2px solid #DCE5E0', display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                  <span aria-hidden="true" style={{ flex: 'none', width: 36, height: 36, borderRadius: 18, background: c.ok ? '#CFE8D7' : '#A32A16', color: c.ok ? '#0E2A21' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800 }}>{c.ok ? '\u2713' : '!'}</span>
                  <span style={{ flex: 1 }}>
                    <b style={{ display: 'block', fontSize: 20, lineHeight: '26px' }}>{c.title}</b>
                    <span style={{ fontSize: 17, lineHeight: '24px', color: c.ok ? '#3C5349' : '#A32A16' }}>{c.text}</span>
                  </span>
                </div>
              ))}
            </div>
            {!shut && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
                <button type="button" onClick={() => ready && act('approve')} aria-disabled={!ready} style={{ minHeight: 64, padding: '0 28px', border: 0, borderRadius: 10, background: ready ? 'var(--brand)' : '#E3EBE6', color: ready ? 'var(--on-brand)' : '#4B6157', fontSize: 20, fontWeight: 700 }}>{ready ? 'Yes, put it on the map' : 'Cannot open yet'}</button>
                <button type="button" onClick={() => act('changes')} style={{ minHeight: 60, padding: '0 26px', border: 0, borderRadius: 10, background: '#E3EBE6', color: '#0E2A21', fontSize: 20, lineHeight: '25px', fontWeight: 700, letterSpacing: '-0.015em' }}>{ready ? 'Ask for a change' : 'Ask for what is missing'}</button>
              </div>
            )}
            {err && <p role="alert" style={{ marginTop: 14, fontWeight: 600, color: '#A32A16' }}>{err}</p>}
            {shut && (
              <p role="status" className="up" style={{ marginTop: 24, padding: '18px 22px 15px', borderRadius: 10, background: '#FFCE1B', fontSize: 21, lineHeight: '29px', fontWeight: 700 }}>{event.state === 'open' ? <>On the map. People can join. <Link to={`/run/${event.id}`}>Open the day</Link></> : `${event.organiser.split(' ')[0]} has a message with what is missing.`}</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
