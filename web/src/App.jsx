import { Navigate, Route, Routes } from 'react-router';
import ComingSoon from './pages/ComingSoon.jsx';
import SiteLayout from './components/SiteLayout.jsx';
import AppHome from './pages/app/AppHome.jsx';
import Sunday from './pages/app/Sunday.jsx';
import Certificate from './pages/Certificate.jsx';
import How from './pages/How.jsx';
import League from './pages/League.jsx';
import Me from './pages/Me.jsx';
import NewEvent from './pages/NewEvent.jsx';
import Results from './pages/Results.jsx';
import Run from './pages/Run.jsx';
import BigScreen from './pages/BigScreen.jsx';
import DeskBrand from './pages/desk/DeskBrand.jsx';
import DeskEvents from './pages/desk/DeskEvents.jsx';
import DeskPeople from './pages/desk/DeskPeople.jsx';
import DeskReport from './pages/desk/DeskReport.jsx';
import DeskToday from './pages/desk/DeskToday.jsx';
import DeskTrees from './pages/desk/DeskTrees.jsx';
import Event from './pages/Event.jsx';
import Events from './pages/Events.jsx';
import Foundation from './pages/Foundation.jsx';
import Gate from './pages/Gate.jsx';
import Help from './pages/Help.jsx';
import Home from './pages/Home.jsx';
import Plans from './pages/Plans.jsx';
import SignIn from './pages/SignIn.jsx';
import Tree from './pages/Tree.jsx';

export default function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path="/events" element={<Events />} />
      <Route path="/events/:id" element={<Event />} />
      <Route path="/new" element={<NewEvent />} />
      <Route path="/run/:id" element={<Run />} />
      <Route path="/run/:id/change" element={<NewEvent />} />
      <Route path="/me" element={<Me />} />
      <Route path="/c/:code" element={<Certificate />} />
      <Route path="/league" element={<League />} />
      <Route path="/results" element={<Results />} />
      <Route path="/how" element={<How />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/desk" element={<DeskToday />} />
      <Route path="/desk/events" element={<DeskEvents />} />
      <Route path="/desk/people" element={<DeskPeople />} />
      <Route path="/desk/trees" element={<DeskTrees />} />
      <Route path="/desk/report" element={<DeskReport />} />
      <Route path="/desk/brand" element={<DeskBrand />} />
      <Route path="/organisations" element={<Plans />} />
      <Route path="/help" element={<Help />} />
      <Route path="/t/:tag" element={<Tree />} />
      <Route path="/f/:slug" element={<Foundation />} />
      <Route path="/screen/:id" element={<BigScreen />} />
      <Route path="/gate/:id" element={<Gate />} />
      <Route path="/app/day/:id" element={<Sunday />} />
      <Route path="/app/:tab?" element={<AppHome />} />
      <Route path="/host/*" element={<Navigate to="/new" replace />} />
      <Route element={<SiteLayout />}>
        <Route path="*" element={<ComingSoon name="Not here" />} />
      </Route>
    </Routes>
  );
}
