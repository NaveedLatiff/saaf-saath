import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { api } from '../api.js';
import Leaf from './Leaf.jsx';

// light: dark words, for a white or yellow page
export default function SiteHeader({ light = false, leaf }) {
  const [me, setMe] = useState(null);
  useEffect(() => { api('/me').then(d => setMe(d.user), () => {}); }, []);
  return (
    <header className={light ? 'site-header light' : 'site-header'}>
      <Link to="/" className="logo"><Leaf vein={light ? '#0E2A21' : '#FFFFFF'} fill={leaf} />Saaf Saath</Link>
      <NavLink to="/events" end>Find an event</NavLink>
      <NavLink to="/new">Start an event</NavLink>
      <NavLink to="/results" className="more">Results</NavLink>
      <NavLink to="/organisations">For organisations</NavLink>
      <NavLink to="/help" className="more">Help</NavLink>
      {me && !me.guest ? <NavLink to="/me">{me.first}</NavLink> : <NavLink to="/signin">Sign in</NavLink>}
    </header>
  );
}
