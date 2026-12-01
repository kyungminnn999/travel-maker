// Comparison-only entry: GitHub UI/behavior kept intact; identical sample props supplied.
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import TripHome from './TripHome.jsx';
import { DayDetailScreen } from './App.jsx';
import { adaptItineraryDetail, parseLocalDate } from './services/itineraryAdapter.js';
import fixture from './comparison-fixture.json';

const initial = adaptItineraryDetail(fixture.detail, fixture.trip, fixture.members, 'me');
const syncHeight = () => document.documentElement.style.setProperty('--app-height', `${window.visualViewport?.height ?? window.innerHeight}px`);
syncHeight();
window.addEventListener('resize', syncHeight);
window.visualViewport?.addEventListener('resize', syncHeight);

function Comparison() {
  const [days, setDays] = useState(initial.days);
  const navigate = (screen) => window.location.assign(`/?screen=${screen}`);
  return <TripHome
    trip={fixture.trip}
    trips={[fixture.trip]}
    days={days}
    scheduleDays={days}
    date={parseLocalDate(fixture.trip.start_date)}
    endDate={parseLocalDate(fixture.trip.end_date)}
    companions={fixture.companions}
    profileName={fixture.profile.name}
    profilePhoto={fixture.profile.photo}
    preferenceTitle={fixture.profile.preferenceTitle}
    preferenceTags={fixture.profile.tags}
    onLogout={() => navigate('login')}
    onRetake={() => navigate('quiz')}
    onInvite={() => navigate('invite')}
    onCreateNewTrip={() => navigate('details-intro')}
    renderSchedule={({dayIndex, onBack}) => <div className="app-viewport"><div className="phone-frame"><DayDetailScreen
      days={days}
      dayIndex={dayIndex}
      startDate={parseLocalDate(fixture.trip.start_date)}
      destination={fixture.trip.destination}
      onBack={onBack}
      onDaysChange={setDays}
    /></div></div>}
  />;
}
createRoot(document.getElementById('root')).render(<Comparison />);
