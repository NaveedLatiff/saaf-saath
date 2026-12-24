import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { api } from '../api.js';
import Leaf from './Leaf.jsx';

const GRID = 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z', PLUS = 'M12 5v14M5 12h14', PAPER = 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3', DAY = 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4';
const PAGES = [
  ['/desk', 'Dashboard', GRID],
  ['/desk/events', 'Events', DAY],
  ['/desk/people', 'People', 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-7 7-7s7 3 7 7M16 4a4 4 0 010 7M18 14c2.500.8 4 3 4 7'],
  ['/desk/trees', 'Trees', 'M12 21V10M12 13c-6 0-7-4-7-8 5 0 7 3 7 8zM12 16c5 0 7-3 7-7-4 0-7 2-7 7z'],
  ['/desk/report', 'Report', PAPER],
  ['/desk/brand', 'Your brand', 'M12 3a9 9 0 100 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3a9 9 0 00-9-9zM7.500 11h.01M11 7.500h.01M15.500 8.500h.01'],
  ['/new', 'New event', PLUS],
];
const MINE = [
  ['/me', 'Dashboard', GRID],
  ['/events', 'Find an event', 'M12 21c5-5 7-8 7-11a7 7 0 10-14 0c0 3 2 6 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z'],
  ['/new', 'Start an event', PLUS],
  ['/league', 'League', 'M8 4h8v6a4 4 0 01-8 0zM8 6H4c0 3 1 5 4 5M16 6h4c0 3-1 5-4 5M12 14v4M8 21h8'],
  ['/results', 'Results', PAPER],
];

function Menu({ title, pages, name }) {
  const go = useNavigate();
  const out = async () => { try { await api('/auth/out', { method: 'POST' }); go('/signin'); } catch { /* still signed in */ } };
  return (
    <header className="desk-header">
      <span className="logo"><Leaf size={28} />{title}</span>
      {pages.map(([to, text, path]) => (
        <NavLink key={to} to={to} end>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>{text}
        </NavLink>
      ))}
      {name && <div className="who">{name}<button type="button" onClick={out}>Sign out</button></div>}
    </header>
  );
}
const useMe = () => {
  const [me, setMe] = useState(null);
  useEffect(() => { api('/me').then(setMe, () => {}); }, []);
  return me;
};

// The menu of the dashboard. only: this person may read the report and nothing else
export default function DeskHeader({ org, only }) {
  const me = useMe();
  return <Menu title={org} name={me?.user?.name} pages={PAGES.filter(p => !only || p[0] === '/desk/report')} />;
}
// The menu of a volunteer or an organiser. An admin keeps the menu of the foundation.
export function MyHeader() {
  const me = useMe(), org = me?.orgs?.find(o => o.role === 'admin');
  return <Menu title={org?.name || 'Saaf Saath'} name={me?.user?.name} pages={org ? PAGES : MINE} />;
}
