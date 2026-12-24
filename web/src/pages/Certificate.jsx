import { useParams } from 'react-router';
import { renderSVG } from 'uqr';
import { useApi } from '../api.js';
import Leaf from '../components/Leaf.jsx';
import Notice from '../components/Notice.jsx';
import { button, Sample } from '../components/Shell.jsx';
import { monthYear } from '../dates.js';
import { count } from '../ui.js';

const small = n => count(n).toLowerCase();
// Anybody with this address can check it. The words come from the server each time.
export default function Certificate() {
  const { code } = useParams(), { data, error } = useApi(`/certificates/${code}`);
  if (!data) return <Notice error={error} />;
  const from = monthYear(data.from), to = monthYear(data.to);
  return (
    <div style={{ minHeight: '100dvh', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26, background: '#1B7F47' }}>
      <main style={{ width: '100%', maxWidth: 620, padding: 'clamp(26px, 6vw, 54px)', borderRadius: 8, background: '#FFFFFF', boxShadow: '0 24px 60px rgba(4,16,11,.35)' }}>
        <p style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 21, fontWeight: 700 }}><Leaf size={28} vein="#0E2A21" />Saaf Saath</p>
        {data.sample && <div style={{ marginTop: 22 }}><Sample /></div>}
        <h1 style={{ marginTop: 40, fontSize: 'clamp(46px, 11vw, 76px)', lineHeight: .95, letterSpacing: '-0.035em', overflowWrap: 'anywhere' }}>{data.name}</h1>
        <p style={{ margin: '22px 0 54px', fontSize: 22, lineHeight: '34px' }}>gave {small(data.hours)} {data.hours === 1 ? 'hour' : 'hours'} to {small(data.mornings)} {data.mornings === 1 ? 'morning' : 'mornings'} in Karachi, {from === to ? `in ${to}` : `from ${from} to ${to}`}.{data.trees > 0 && ` ${data.trees === 1 ? 'A tree planted that way is' : `${count(data.trees)} trees planted that way are`} alive.`}</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20 }}>
          <p style={{ flex: 1 }}><b>{data.orgs.join(', ')}</b><br />counted these hours at the gate</p>
          <div style={{ width: 120, textAlign: 'center', fontSize: 15, lineHeight: '20px' }}><div dangerouslySetInnerHTML={{ __html: renderSVG(`${window.location.origin}/c/${code}`, { border: 0 }) }} />Scan to check it</div>
        </div>
      </main>
      <button type="button" className="no-print" onClick={() => window.print()} style={button}>Save as PDF</button>
    </div>
  );
}
