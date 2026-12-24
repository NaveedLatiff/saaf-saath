import { useApi } from '../api.js';
import Notice from '../components/Notice.jsx';
import Shell, { Sample } from '../components/Shell.jsx';
import { number } from '../ui.js';

export default function League() {
  const { data, error } = useApi('/league');
  if (!data) return <Notice error={error} />;
  const top = data.people[0]?.points || 1;
  return (
    <Shell title="Most points so far" lead="Points are for coming, staying to the end, and trees that live. Nothing for bags, so nobody drags garbage around for points.">
      {data.people.some(p => p.sample) && <Sample />}
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
        {data.people.map((p, i) => <li key={i} className="n" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 16, minHeight: 62, padding: '0 20px', borderRadius: 10, overflow: 'hidden', background: '#EDF3EF', fontSize: 21 }}><span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${p.points / top * 100}%`, background: p.me ? '#FFCE1B' : '#DDEFE3' }} /><b style={{ position: 'relative', width: 34 }}>{i + 1}</b><b style={{ position: 'relative', flex: 1 }}>{p.name}{p.me && ', you'}</b><span style={{ position: 'relative' }}>{number(p.points)}</span></li>)}
      </ol>
    </Shell>
  );
}
