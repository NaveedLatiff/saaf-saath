import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, useApi } from '../api.js';
import Leaf from '../components/Leaf.jsx';
import Notice from '../components/Notice.jsx';
import { dayMonth, dayOf, isoDay, monthOf, weekday } from '../dates.js';
import { shrink } from '../shrink.js';
import { softButton, yellowButton } from '../ui.js';

const WEEK = 7 * 864e5;
const wateredOn = at => (!at ? 'Nobody has told us about water yet.' : isoDay(at) === isoDay(Date.now()) ? 'Watered today.' : `Last watered on ${Date.now() - at < WEEK ? weekday(at) : dayMonth(at)}.`);

// Opened by the QR code on the tag of a tree. No sign in, so a neighbour with a bucket can use it.
export default function Tree() {
  const { tag } = useParams();
  const { data, setData, error } = useApi(`/trees/${encodeURIComponent(tag)}`);
  const [said, setSaid] = useState('');
  const [err, setErr] = useState('');
  const file = useRef(null), state = useRef('alive');
  if (!data) return <Notice error={error} dark />;

  const { tree, care } = data, kind = tree.species.toLowerCase();
  const story = tree.dead ? `It stood here: ${tree.place}. We keep it in the count.`
    : `${tree.home} waters it. ${tree.person ? `${tree.person} planted it on ${dayMonth(tree.plantedAt)} and sends the photos.` : `It was planted on ${dayMonth(tree.plantedAt)}.`}`;
  const day = at => `${dayOf(at)} ${monthOf(at)}`;
  const steps = [{ name: 'Planted', text: day(tree.plantedAt), colour: '#FFCE1B' }, ...tree.checks.map(c => ({
    name: `Day ${c.day}`,
    text: c.state ? { alive: 'Alive', weak: 'Weak', dead: 'Died' }[c.state] : tree.dead ? '' : c.due < Date.now() ? 'Photo late' : day(c.due),
    colour: c.state === 'dead' ? '#B08D6A' : c.state ? '#FFCE1B' : '#365449',
  }))];
  const msg = tree.dead ? '' : said || wateredOn(tree.wateredAt);
  const ask = what => { state.current = what; file.current.click(); };
  const send = async e => {
    const photo = e.target.files[0];
    e.target.value = '';
    if (!photo || (state.current === 'dead' && !window.confirm('Did this tree die? It stays in the count as dead.'))) return;
    setErr('');
    try {
      const r = await fetch(`/api/trees/${tree.tag}/check?state=${state.current}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: await shrink(photo) }), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setData(() => d);
      setSaid('The photo is in. Thank you.');
    } catch (x) { setErr(x.message); }
  };
  const press = async what => {
    setErr('');
    try {
      const answer = await api(`/trees/${tree.tag}/${what}`, { method: 'POST' });
      if (what === 'water') setData(() => answer);
      setSaid(what === 'water' ? 'Watered today, by you. Thank you.' : 'The people who look after it have a message now.');
    } catch (e) { setErr(e.message); }
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#0E2A21', color: '#FFFFFF' }}>
      <main style={{ display: 'flex', flexWrap: 'wrap', minHeight: 900 }}>
        <div style={{ position: 'relative', flex: '1 1 420px', minHeight: 620 }}>
          <img src={tree.dead ? '/img/d2.webp' : '/img/s2.webp'} alt={tree.dead ? 'A dry sapling in a green guard' : 'A young neem in a green guard with a yellow tag'} draggable="false" style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 46%' }} />
        </div>
        <section style={{ flex: '1.3 1 520px', minWidth: 0, padding: '40px clamp(20px, 4vw, 64px) 48px', display: 'flex', flexDirection: 'column' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#FFFFFF', fontSize: 21, fontWeight: 700, letterSpacing: '-0.015em', textDecoration: 'none' }}>
            <Leaf size={26} />
            Saaf Saath
          </Link>
          <h1 style={{ marginTop: 60, fontSize: 'clamp(72px, 10vw, 156px)', lineHeight: .86, fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>{tree.dead ? `This ${kind} did not live` : `This ${kind} is ${tree.day} ${tree.day === 1 ? 'day' : 'days'} old`}</h1>
          <p style={{ maxWidth: 560, marginTop: 26, fontSize: 22, lineHeight: '32px' }}>{story}</p>
          <ol className="n" style={{ margin: '44px 0 0', padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
            {steps.map(s => (
              <li key={s.name}>
                <span style={{ display: 'block', height: 16, borderRadius: 8, background: s.colour }} />
                <b style={{ display: 'block', marginTop: 10, fontSize: 'clamp(14px, 4vw, 20px)', lineHeight: '24px' }}>{s.name}</b>
                <span style={{ fontSize: 16, lineHeight: '21px', color: '#D3E0DA' }}>{s.text}</span>
              </li>
            ))}
          </ol>
          <div style={{ marginTop: 'auto', paddingTop: 48 }}>
            <p role="status" style={{ marginBottom: 14, fontSize: 21, fontWeight: 600 }}>{err || msg}</p>
            {care && !tree.dead && (
              <div style={{ marginBottom: 18, padding: '20px 22px', borderRadius: 14, background: '#1C3C31' }}>
                <b style={{ fontSize: 23 }}>{care.due ? `The day ${care.due} photo is due. How is it?` : 'You look after this tree'}</b>
                <input ref={file} type="file" accept="image/*" capture="environment" onChange={send} aria-label="Photo of the tree" style={{ display: 'none' }} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                  {care.due && <button type="button" onClick={() => ask('alive')} style={yellowButton}>Alive, take a photo</button>}
                  {care.due && <button type="button" onClick={() => ask('weak')} style={softButton}>Weak, take a photo</button>}
                  <button type="button" onClick={() => ask('dead')} style={{ ...softButton, background: '#FBE3DD', color: '#7A1F10' }}>It died, take a photo</button>
                </div>
              </div>
            )}
            {care?.photo && <p style={{ marginBottom: 14 }}><a href={`/api/trees/${tree.tag}/photo`} target="_blank" rel="noreferrer" style={{ color: '#FFFFFF', fontWeight: 700 }}>See the last photo</a></p>}
            {!tree.dead && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button type="button" onClick={() => press('water')} style={yellowButton}>I just watered it</button>
              <button type="button" onClick={() => press('wrong')} style={{ ...softButton, background: '#24463A', color: '#FFFFFF' }}>Something is wrong</button>
            </div>}
          </div>
        </section>
      </main>
    </div>
  );
}
