import { useState } from 'react';
import DeskHeader from '../../components/DeskHeader.jsx';
import Notice from '../../components/Notice.jsx';
import { api } from '../../api.js';
import { dayOf, isoDay, monthOf } from '../../dates.js';
import { count, softButton } from '../../ui.js';
import { useDesk } from '../../useDesk.js';

const FIRST = 12;
// A name that starts like a formula must stay a name when Excel opens the file.
const cell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;

export default function DeskPeople() {
  const { data, setData, error } = useDesk('/desk/people');
  const [q, setQ] = useState('');
  const [by, setBy] = useState('events');
  const [many, setMany] = useState(FIRST);
  const [made, setMade] = useState([]); // leaders made on this visit
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState('');
  if (!data) return <Notice error={error} />;

  const found = data.people.filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b[by] - a[by] || a.id - b.id);
  const ready = data.people.filter(p => p.canLead).length;
  const lead = async p => {
    setErr('');
    try {
      const { person } = await api(`/desk/people/${p.id}/leader`, { method: 'POST' });
      setMade(m => [...m, person.id]);
      setData(d => ({ ...d, people: d.people.map(x => (x.id === person.id ? person : x)) }));
    } catch (e) { setErr(e.message); }
  };
  const save = () => {
    const rows = [['Name', 'Level', 'Events', 'Hours', 'Last came'], ...found.map(p => [p.name, p.level, p.events, p.hours, isoDay(p.last)])];
    const url = URL.createObjectURL(new Blob(['\uFEFF', rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: 'people.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setSaved(true);
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#F2F5F3', color: '#0E2A21' }}>
      <DeskHeader org={data.org} />
      <main style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 32, paddingBottom: 70 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '20px 40px' }}>
          <h1 style={{ flex: '1 1 520px', fontSize: 36, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{!ready ? 'Everybody who came' : `${count(ready)} ${ready === 1 ? 'person' : 'people'} could lead a team now`}</h1>
          <label style={{ flex: '0 1 330px', fontWeight: 600 }}>
            Find a person
            <input value={q} onChange={e => { setQ(e.target.value); setMany(FIRST); }} type="search" style={{ display: 'block', width: '100%', height: 58, marginTop: 5, padding: '0 18px', border: '2px solid #0E2A21', borderRadius: 10, background: '#FFFFFF', fontSize: 19, fontWeight: 600 }} />
          </label>
        </div>
        <div className="panel" style={{ overflowX: 'auto', marginTop: 24 }}>
          <table className="t n" style={{ width: '100%', minWidth: 860 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '26%' }}>Name</th>
                <th scope="col" style={{ width: '18%' }}>Level</th>
                <th scope="col" style={{ width: '12%' }}>
                  <button type="button" onClick={() => setBy('events')} aria-pressed={by === 'events'} style={{ minHeight: 44, padding: 0, border: 0, background: 'none', fontSize: 21, fontWeight: 700, textDecoration: by === 'events' ? 'underline' : 'none', textUnderlineOffset: 5 }}>Events</button>
                </th>
                <th scope="col" style={{ width: '12%' }}>
                  <button type="button" onClick={() => setBy('hours')} aria-pressed={by === 'hours'} style={{ minHeight: 44, padding: 0, border: 0, background: 'none', fontSize: 21, fontWeight: 700, textDecoration: by === 'hours' ? 'underline' : 'none', textUnderlineOffset: 5 }}>Hours</button>
                </th>
                <th scope="col" style={{ width: '14%' }}>Last came</th>
                <td style={{ width: '18%' }} />
              </tr>
            </thead>
            <tbody>
              {found.slice(0, many).map(p => (
                <tr key={p.id}>
                  <th scope="row" style={{ fontSize: 20 }}>{p.name}</th>
                  <td>{p.level}</td>
                  <td>{p.events}</td>
                  <td>{p.hours}</td>
                  <td>{dayOf(p.last)} {monthOf(p.last)}</td>
                  <td style={{ paddingTop: 8, paddingBottom: 6 }}>
                    {(p.canLead || made.includes(p.id)) && (
                      <button type="button" onClick={() => p.canLead && lead(p)} aria-disabled={!p.canLead} style={{ minHeight: 44, padding: '0 16px', border: 0, borderRadius: 8, background: p.canLead ? '#FFCE1B' : '#CFE8D7', fontSize: 17, fontWeight: 700 }}>{p.canLead ? 'Make leader' : 'Leader now'}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!found.length && (
          <p style={{ padding: '30px 0', fontSize: 22 }}>Nobody by that name. Try the first name only.</p>
        )}
        {err && <p role="alert" style={{ marginTop: 14, fontWeight: 600, color: '#A32A16' }}>{err}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px 26px', marginTop: 28 }}>
          {found.length > many && <button type="button" onClick={() => setMany(many + 50)} style={softButton}>Show more</button>}
          <button type="button" onClick={save} style={softButton}>{saved ? 'Saved to your downloads' : 'Export the list'}</button>
          <p style={{ flex: 1, minWidth: 260, fontSize: 17, lineHeight: '25px' }}>Showing {Math.min(many, found.length)} of {data.people.length} people. Phone numbers stay hidden here. The organiser of a coming event can see them.</p>
        </div>
      </main>
    </div>
  );
}
