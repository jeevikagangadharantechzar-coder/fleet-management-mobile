import { RefreshControl } from 'react-native';
import { BellRing, CalendarCheck, Clock, History, Navigation } from 'lucide-react-native';
import { trips } from '../../src/api';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import TripRow from '../../src/components/TripRow';
import { EmptyState, ErrorBanner, Loading, PageHeader, Panel } from '../../src/components/ui';
import { colors } from '../../src/theme';

const ON_ROAD = ['In Progress', 'Paused'];
const FINISHED = ['Completed', 'Closed', 'Cancelled', 'Rejected'];

function Rows({ list, emptyTitle, emptyText, icon }) {
  if (!list.length) return <EmptyState icon={icon} title={emptyTitle} text={emptyText} />;
  return list.map((t, i) => <TripRow key={t._id} trip={t} last={i === list.length - 1} />);
}

// Same sections as the web Driver cockpit (pages/trips/DriverCockpitPage.jsx).
export default function Trips() {
  const { data, error, loading, refreshing, refresh, reload } = useLoader(async () => (await trips.mine()).trips, ['trips']);

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }

  const all = data || [];
  const active = all.filter((t) => ON_ROAD.includes(t.status));
  const waiting = all.filter((t) => t.status === 'Assigned');
  const upcoming = all.filter((t) => t.status === 'Accepted').sort((a, b) => new Date(a.scheduledStartTime) - new Date(b.scheduledStartTime));
  const history = all.filter((t) => FINISHED.includes(t.status));

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
      <PageHeader eyebrow="My trips" title="Driver cockpit" subtitle="Accept trips, drive, update your journey and submit expenses." />
      <ErrorBanner message={error ? `Couldn't load your trips. ${error}` : null} onRetry={reload} />

      {active.length ? (
        <Panel title="Trip on the road" subtitle="Tap to update your journey" icon={Navigation} iconColor="#5eead4" bodyStyle={null} style={{ borderColor: 'rgba(45,212,191,0.35)' }}>
          <Rows list={active} />
        </Panel>
      ) : null}

      <Panel title="Waiting for your response" subtitle="Accept or decline" icon={BellRing} iconColor="#fcd34d" bodyStyle={null}>
        <Rows list={waiting} icon={BellRing} emptyTitle="Nothing waiting" emptyText="New trip assignments will appear here." />
      </Panel>

      <Panel title="Upcoming trips" subtitle={'Accepted – start when you leave'} icon={CalendarCheck} bodyStyle={null}>
        <Rows list={upcoming} icon={Clock} emptyTitle="No upcoming trips" emptyText="Trips you accept will be listed here." />
      </Panel>

      <Panel title="Trip history" subtitle="Completed, closed and cancelled" icon={History} iconColor={colors.muted} bodyStyle={null}>
        <Rows list={history} icon={History} emptyTitle="No finished trips yet" emptyText="Completed trips will be listed here." />
      </Panel>
    </Screen>
  );
}
