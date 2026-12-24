import DeskHeader from '../../components/DeskHeader.jsx';
import Leaf from '../../components/Leaf.jsx';
import Notice from '../../components/Notice.jsx';
import { dayOf, monthOf } from '../../dates.js';
import { count, number, yellowButton } from '../../ui.js';
import { useDesk } from '../../useDesk.js';

export default function DeskReport() {
  const { data, error } = useDesk('/desk/report');
  if (!data) return <Notice error={error} />;
  if (!data.rows.length) return <><DeskHeader org={data.org} only={data.only} /><Notice error={{ message: 'Your report starts with the first cleanup you close.' }} /></>;
  const places = `${count(data.rows.length).toLowerCase()} ${data.rows.length === 1 ? 'place' : 'places'}`;

  return (
    <div style={{ position: 'relative', minHeight: '100vh', fontSize: 19, lineHeight: '29px', overflowX: 'clip', background: '#F2F5F3', color: '#0E2A21' }}>
      <DeskHeader org={data.org} only={data.only} />
      <main className="print" style={{ paddingLeft: 'var(--side)', paddingRight: 'var(--side)', paddingTop: 32, paddingBottom: 80 }}>
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginBottom: 30 }}>
          <p style={{ fontSize: 20, fontWeight: 600 }}>Your donors see exactly this page.</p>
          <button type="button" onClick={() => window.print()} style={yellowButton}>Save as PDF</button>
        </div>
        <article style={{ padding: 'clamp(24px, 4.6vw, 68px)', borderRadius: 10, background: '#EDF4EF' }}>
          <p style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
            <Leaf size={26} />
            {data.org}, {data.year}
          </p>
          <h1 className="n" style={{ marginTop: 26, fontSize: 'clamp(80px, 17vw, 250px)', lineHeight: .82, fontWeight: 700, textWrap: 'balance', letterSpacing: '-0.035em' }}>{number(data.kg)} kg</h1>
          <p style={{ maxWidth: 820, marginTop: 24, fontSize: 'clamp(24px, 2.4vw, 34px)', lineHeight: 1.25, fontWeight: 600, letterSpacing: '-0.015em', textWrap: 'balance' }}>lifted from {places} in Karachi by people who came {number(data.came)} times, and weighed at the truck each time.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 6, marginTop: 44, borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ height: 340 }}>
              <img src="/img/w0.webp" alt="A street before" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '45% 78%' }} />
            </div>
            <div style={{ height: 340 }}>
              <img src="/img/w1.webp" alt="The same street after" draggable="false" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '45% 78%' }} />
            </div>
          </div>
          <div style={{ overflowX: 'auto', marginTop: 48 }}>
            <table className="t n" style={{ width: '100%', minWidth: 640 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '18%' }}>Date</th>
                  <th scope="col" style={{ width: '46%' }}>Place</th>
                  <th scope="col" style={{ width: '18%', textAlign: 'right' }}>People</th>
                  <th scope="col" style={{ width: '18%', textAlign: 'right' }}>Kilos</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map(e => (
                  <tr key={e.id}>
                    <td>{dayOf(e.at)} {monthOf(e.at)}</td>
                    <th scope="row">{e.name}</th>
                    <td style={{ textAlign: 'right' }}>{number(e.came)}</td>
                    <td style={{ textAlign: 'right' }}>{number(e.kg)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td>{count(data.rows.length)} {data.rows.length === 1 ? 'event' : 'events'}</td>
                  <td style={{ textAlign: 'right' }}>{number(data.came)}</td>
                  <td style={{ textAlign: 'right' }}>{number(data.kg)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '34px 60px', marginTop: 60 }}>
            {data.wrong && (
              <section>
                <h2 style={{ fontSize: 38, lineHeight: '39px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>What went wrong</h2>
                <p style={{ marginTop: 12 }}>{data.wrong}</p>
              </section>
            )}
            {data.after && (
              <section>
                <h2 style={{ fontSize: 38, lineHeight: '39px', fontWeight: 700, letterSpacing: '-0.035em', textWrap: 'balance' }}>What happened to it</h2>
                <p style={{ marginTop: 12 }}>{data.after}</p>
              </section>
            )}
          </div>
        </article>
      </main>
    </div>
  );
}
