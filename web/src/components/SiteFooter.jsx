import { Link } from 'react-router';

export default function SiteFooter({ light = false }) {
  return (
    <footer className={light ? 'site-footer light' : 'site-footer'}>
      <span>Saaf Saath, Karachi</span>
      <Link to="/how">How it works</Link>
      <Link to="/results">Results</Link>
      <Link to="/league">League</Link>
      <Link to="/help">Help and privacy</Link>
      <Link to="/signin">Organisation sign in</Link>
    </footer>
  );
}
