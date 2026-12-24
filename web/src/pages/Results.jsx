import { Link } from 'react-router';
import { useApi } from '../api.js';
import Notice from '../components/Notice.jsx';
import Shell, { Sample } from '../components/Shell.jsx';
import { dayMonth } from '../dates.js';
import { ALT, number, photo } from '../ui.js';

export default function Results() {
  const { data, error } = useApi('/results');
  if (!data) return <Notice error={error} />;
  return (
    <Shell wide title={`${number(data.kg)} kilos off the street`} lead={`People came ${number(data.came)} times. Every kilo was weighed at the truck, and every person was counted at the gate.`}>
      {data.sample && <Sample />}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 18 }}>
        {data.events.map(e => (
          <article key={e.id} style={{ borderRadius: 14, overflow: 'hidden', background: '#EDF3EF' }}>
            <img src={photo(e)} alt={ALT[e.kind]} loading="lazy" style={{ display: 'block', width: '100%', height: 190, objectFit: 'cover', objectPosition: e.imagePos }} />
            <div className="n" style={{ padding: '18px 20px' }}>
              <h2 style={{ fontSize: 25, lineHeight: '29px', letterSpacing: '-0.025em' }}>{e.name}</h2>
              <p style={{ fontSize: 17, lineHeight: '25px' }}>{e.place}, {dayMonth(e.startsAt)}</p>
              <p style={{ marginTop: 10, fontWeight: 700 }}>{e.kg ? `${number(e.kg)} kg, ` : ''}{e.came} {e.came === 1 ? 'person' : 'people'}</p>
              <Link to={`/f/${e.slug}`} style={{ display: 'inline-block', padding: '8px 0', fontSize: 17 }}>{e.org}</Link>
            </div>
          </article>
        ))}
      </div>
    </Shell>
  );
}
