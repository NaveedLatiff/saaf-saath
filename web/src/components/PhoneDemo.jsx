import { useState } from 'react';
import { useNavigate } from 'react-router';
import After from '../pages/app/After.jsx';
import Bags from '../pages/app/Bags.jsx';
import Before from '../pages/app/Before.jsx';
import Done from '../pages/app/Done.jsx';
import MapHome from '../pages/app/MapHome.jsx';
import Scan from '../pages/app/Scan.jsx';
import Team from '../pages/app/Team.jsx';
import TreeScreen from '../pages/app/TreeScreen.jsx';
import { useApi } from '../api.js';
import AppNav from './AppNav.jsx';

const GOAL = 12;
// The clean street shows through in eight patches as the bags go up.
const PATCHES = [[50, 60], [18, 66], [82, 58], [34, 56], [66, 68], [8, 56], [94, 66], [50, 72]];
const cleanMask = k => (k >= 1 ? 'linear-gradient(#000, #000)' : PATCHES.map(([x, y], i) => {
  const r = Math.max(0, Math.min(1, k * 8.6 - i * .92)) * 37;
  return `radial-gradient(ellipse ${(r * 1.05).toFixed(1)}% ${(r * .62).toFixed(1)}% at ${x}% ${y}%, #000 55%, transparent 100%)`;
}).join(', '));
const cover = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };

// The map in the demo phone shows the real events.
function DemoMap({ onNav }) {
  const go = useNavigate(), { data } = useApi('/events');
  return data && <MapHome brand="Saaf Saath" events={data.events.slice(0, 3)} clean={data.clean} onFind={() => go('/events')} onOpen={e => go(`/events/${e.id}`)} onNav={onNav} />;
}

// A phone on the website that plays the Sunday with sample data. Nothing here is saved.
export default function PhoneDemo({ start, top = 0 }) {
  const go = useNavigate();
  const [screen, setScreen] = useState(start);
  const [bags, setBags] = useState(start === 'bags' ? 7 : 0);
  const mask = cleanMask(screen === 'after' ? 1 : screen === 'bags' ? bags / GOAL : 0);
  const share = async () => {
    const url = window.location.origin;
    try { if (navigator.share) await navigator.share({ title: 'Saaf Saath', url }); else window.open(`https://wa.me/?text=${encodeURIComponent(url)}`, '_blank', 'noopener'); } catch { /* they closed the share sheet */ }
  };

  const nav = id => { if (['map', 'scan', 'tree'].includes(id)) setScreen(id); };

  return (
    <div style={{ position: 'relative', flex: 'none', width: 398, height: 852, marginTop: top, padding: 10, borderRadius: 62, background: '#0E2A21', boxSizing: 'content-box' }}>
      <div style={{ position: 'relative', width: 390, height: 844, margin: 4, borderRadius: 52, overflow: 'hidden', transform: 'translateZ(0)', containerType: 'size', background: '#0E2A21', color: '#FFFFFF', fontSize: 18, lineHeight: '26px' }}>
        {['before', 'bags', 'after'].includes(screen) && (
          <div aria-hidden="true">
            <img src="/img/t0.webp" alt="" draggable="false" style={cover} />
            <img src="/img/t1.webp" alt="" draggable="false" style={{ ...cover, WebkitMaskImage: mask, maskImage: mask }} />
          </div>
        )}
        {screen === 'map' && <DemoMap onNav={nav} />}
        {screen === 'tree' && <><TreeScreen home="Nazimabad Girls College" days={58} nextText="Your next photo is on day 90, for 100 points." /><AppNav on="tree" onGo={nav} /></>}
        {screen === 'scan' && <Scan onFound={() => setScreen('team')} onBack={() => go('/events')} onHelp={() => go('/help')} />}
        {screen === 'team' && <Team name="Ayesha" here={57} team={4} task="Plastic, from the gate to the bins" crew="Ten of you. Faraz leads. Leave glass, needles and anything that smells of chemicals, and call him." onNext={() => setScreen('before')} />}
        {screen === 'before' && <Before onShoot={() => { setBags(0); setScreen('bags'); }} />}
        {screen === 'bags' && <Bags count={bags} goal={GOAL} onBag={() => setBags(n => Math.min(GOAL, n + 1))} onNext={() => setScreen('after')} />}
        {screen === 'after' && <After onShoot={() => setScreen('done')} />}
        {screen === 'done' && <Done reveal={start !== 'done'} points={100} kg={38} onShare={share} onMap={() => go('/events')} />}
      </div>
    </div>
  );
}
