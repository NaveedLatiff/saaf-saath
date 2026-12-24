import { useState } from 'react';
import { Link } from 'react-router';
import DeskHeader from '../../components/DeskHeader.jsx';
import Notice from '../../components/Notice.jsx';
import { api } from '../../api.js';
import { softButton } from '../../ui.js';
import { useDesk } from '../../useDesk.js';

const FIRST = 15;
const STATE = {
  late: { name: 'Photo late', background: '#FFF1C2', color: '#5C4300' },
  died: { name: 'Died', background: '#FBE3DD', color: '#7A1F10' },
  alive: { name: 'Alive', background: '#CFE8D7', color: '#0F4A29' },
};
const ORDER = Object.keys(STATE); // what needs somebody comes first
const small = { minHeight: 48, padding: '0 16px', border: 0, borderRadius: 8, fontSize: 17, fontWeight: 700, whiteSpace: 'nowrap' };

function newsOf(t) {
  if (t.state === 'alive') return 'Every photo is in';
  if (t.state === 'late') return `Day ${t.day} photo is ${t.daysLate < 1 ? 'due today' : `${t.daysLate} ${t.daysLate === 1 ? 'day' : 'days'} late`}`;
  return `${t.day ? `Day ${t.day}. ` : ''}${t.note}`;
}

export default function DeskTrees() {
  const { data, setData, error } = useDesk('/desk/trees');
  const [only, setOnly] = useState('');
  const [q, setQ] = useState('');
  const [many, setMany] = useState(FIRST);
  const [done, setDone] = useState({}); // what a button did, by tag
  const [err, setErr] = useState('');
  if (!data) return <Notice error={error} />;
  const { trees } = data;
  if (!trees.length) return <><DeskHeader org={data.org} /><Notice error={{ message: 'No trees yet. They appear here after the first planting morning.' }} /></>;

  const n = state => trees.filter(t => t.state === state).length;
  const text = q.trim().toLowerCase();
  const found = trees.filter(t => (!only || t.state === only) && `${t.tag} ${t.home} ${t.place} ${t.person}`.toLowerCase().includes(text))
    .sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || b.daysLate - a.daysLate || a.tag.localeCompare(b.tag));
  const cards = [['', trees.length, 'Planted'], ['alive', n('alive'), 'Alive'], ['late', n('late'), 'Photo late'], ['died', n('died'), 'Died']];
  const act = async t => {
    setErr('');
    try {
      const { text: said } = await api(`/desk/trees/${t.tag}/${t.state === 'late' ? 'remind' : 'replant'}`, { method: 'POST' });
      setDone(d => ({ ...d, [t.tag]: said }));
      setData(d => ({ ...d, trees: d.trees.map(x => (x.tag === t.tag ? { ...x, asked: true } : x)) }));
    } catch (e) { setErr(e.message); }
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#F2F5F3', color: '#0E2A21' }}>
      <DeskHeader org={data.org} />
      <main style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 32, paddingBottom: 70 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '20px 40px' }}>
          <div style={{ flex: '1 1 520px' }}>
            <h1 style={{ fontSize: 36, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.035em' }}>Trees</h1>
            <p style={{ maxWidth: 640, marginTop: 8 }}>A school, shop or mosque waters each tree. A volunteer sends its photo on day 30, 90, 180 and 365, so you can prove it is alive.</p>
          </div>
          <label style={{ flex: '0 1 330px', fontWeight: 600 }}>
            Find a tree
            <input value={q} onChange={e => { setQ(e.target.value); setMany(FIRST); }} type="search" placeholder="Number, place or person" style={{ display: 'block', width: '100%', height: 58, marginTop: 5, padding: '0 18px', border: '2px solid #0E2A21', borderRadius: 10, background: '#FFFFFF', fontSize: 19, fontWeight: 600 }} />
          </label>
        </div>
        <div className="n" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginTop: 28 }}>
          {cards.map(([state, count, name]) => (
            <button key={name} type="button" onClick={() => { setOnly(state); setMany(FIRST); }} aria-pressed={only === state} style={{ padding: '18px 20px 14px', border: `2px solid ${only === state ? '#0E2A21' : '#DCE5E0'}`, borderRadius: 10, background: only === state ? '#EDF3EF' : '#FFFFFF', textAlign: 'left' }}>
              <span style={{ display: 'block', fontSize: 17, lineHeight: '22px', fontWeight: 600, color: '#3C5349' }}>{name}</span>
              <b style={{ display: 'block', marginTop: 8, fontSize: 44, lineHeight: '44px', letterSpacing: '-0.035em' }}>{count}</b>
            </button>
          ))}
        </div>
        {err && <p role="alert" style={{ marginTop: 18, fontWeight: 600, color: '#A32A16' }}>{err}</p>}
        <div className="panel" style={{ overflowX: 'auto', marginTop: 16 }}>
          <table className="t n" style={{ width: '100%', minWidth: 940 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '9%' }}>Tree</th>
                <th scope="col" style={{ width: '14%' }}>State</th>
                <th scope="col" style={{ width: '25%' }}>Who waters it</th>
                <th scope="col" style={{ width: '13%' }}>Volunteer</th>
                <th scope="col" style={{ width: '20%' }}>Latest</th>
                <td style={{ width: '19%' }} />
              </tr>
            </thead>
            <tbody>
              {found.slice(0, many).map(t => {
                const { name, ...tone } = STATE[t.state];
                return (
                  <tr key={t.tag}>
                    <th scope="row"><Link to={`/t/${t.tag}`}>{t.tag}</Link></th>
                    <td><span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 8, fontSize: 16, lineHeight: '22px', fontWeight: 700, whiteSpace: 'nowrap', ...tone }}>{name}</span></td>
                    <td>{t.home}{t.place && t.place !== t.home && <span style={{ display: 'block', fontSize: 16, lineHeight: '21px', color: '#3C5349' }}>{t.place}</span>}</td>
                    <td>{t.person || 'Nobody yet'}</td>
                    <td>{newsOf(t)}{t.photo && <a href={`/api/trees/${t.tag}/photo`} target="_blank" rel="noreferrer" style={{ display: 'block' }}>See the photo</a>}</td>
                    <td style={{ paddingTop: 8, paddingBottom: 6 }}>
                      {t.state === 'alive' ? null : t.asked ? <span style={{ display: 'inline-block', paddingTop: 10, fontSize: 17, fontWeight: 600, color: '#146237' }}>{done[t.tag] || (t.state === 'late' ? 'Reminder sent' : 'New tree asked for')}</span>
                        : <button type="button" onClick={() => act(t)} style={{ ...small, background: '#FFCE1B' }}>{t.state === 'late' ? 'Send reminder' : 'Replace it'}</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!found.length && <p style={{ padding: '30px 0', fontSize: 22 }}>No tree like that. Try the number on the tag.</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '14px 26px', marginTop: 28 }}>
          {found.length > many && <button type="button" onClick={() => setMany(many + 50)} style={softButton}>Show more</button>}
          <p style={{ fontSize: 17, lineHeight: '25px' }}>Showing {Math.min(many, found.length)} of {found.length}. Trees that died stay in the count.</p>
        </div>
      </main>
    </div>
  );
}
