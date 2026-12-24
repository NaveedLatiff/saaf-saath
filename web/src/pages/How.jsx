import { Link } from 'react-router';
import Shell, { button, h2 } from '../components/Shell.jsx';

const PARTS = [
  { title: 'You come for one morning', img: 'w0', pos: '40% 80%', alt: 'Garbage bags along a school wall', to: '/events', go: 'Find an event', steps: ['Find a place on the map and press I am coming.', 'Scan the board at the gate. You get a team and a job.', 'Take the before photo, tap once for each bag, take the after photo.', 'You get points, and a certificate anybody can check.'] },
  { title: 'You run a morning', img: 'g1', pos: '40% 76%', alt: 'Bottles and boxes in sorted piles', to: '/new', go: 'Start an event', steps: ['Answer four questions: what, where, when, and who takes the waste.', 'The foundation says yes, and it is on the map.', 'On the day you see who came, the bags and the truck.', 'Weigh it and close it. Everybody gets their points.'] },
  { title: 'Your foundation proves it', img: 't1', pos: '50% 60%', alt: 'A clean painted wall', to: '/organisations', go: 'For organisations', steps: ['Your name and your colour on every page.', 'No event opens without a named person who takes the waste.', 'One report for your donors, with what went wrong too.'] },
  { title: 'A tree gets a home first', img: 's2', pos: '50% 38%', alt: 'A neem sapling in a green guard', to: '/t/0412', go: 'See a tree', steps: ['A school, a shop or a mosque promises to water it. No home, no tree.', 'A photo on day 30, 90, 180 and 365.', 'We count the ones that die, and we show them.'] },
];

export default function How() {
  return (
    <Shell wide title="How it works" lead="People in Karachi do come to clean. This shows who came, where the waste went, and which trees lived.">
      {PARTS.map((p, i) => (
        <section key={p.title} style={{ display: 'flex', flexWrap: 'wrap', flexDirection: i % 2 ? 'row-reverse' : 'row', gap: '24px 56px', alignItems: 'center', padding: '30px 0' }}>
          <img src={`/img/${p.img}.webp`} alt={p.alt} loading="lazy" style={{ flex: '1 1 340px', minWidth: 0, width: '100%', height: 380, borderRadius: 14, objectFit: 'cover', objectPosition: p.pos }} />
          <div style={{ flex: '1 1 340px' }}>
            <h2 style={{ ...h2, fontSize: 46, lineHeight: '46px' }}>{p.title}</h2>
            <ol style={{ margin: '18px 0 22px', paddingLeft: 26, display: 'grid', gap: 10 }}>{p.steps.map(t => <li key={t}>{t}</li>)}</ol>
            <Link to={p.to} style={button}>{p.go}</Link>
          </div>
        </section>
      ))}
    </Shell>
  );
}
