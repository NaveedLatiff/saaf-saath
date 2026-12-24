import { Outlet } from 'react-router';
import SiteFooter from './SiteFooter.jsx';
import SiteHeader from './SiteHeader.jsx';

export default function SiteLayout() {
  return (
    <div className="page">
      <SiteHeader />
      <main><Outlet /></main>
      <SiteFooter />
    </div>
  );
}
