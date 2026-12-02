import { RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarDays, CarFront, CircleDashed, Clock, Navigation, Plus, Route, UserRoundCheck } from 'lucide-react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { dashboard } from '../../src/api';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import MetricCard from '../../src/components/MetricCard';
import TripRow from '../../src/components/TripRow';
import { Button, EmptyState, ErrorBanner, Loading, PageHeader, Panel } from '../../src/components/ui';
import { colors } from '../../src/theme';

function TripList({ trips, emptyTitle, emptyText, icon = Clock }) {
  if (!trips?.length) return <EmptyState icon={icon} title={emptyTitle} text={emptyText} />;
  return trips.map((t, i) => <TripRow key={t._id} trip={t} showDriver last={i === trips.length - 1} />);
}

// Same content as the web Dispatch dashboard (pages/dashboard/DispatchDashboard.jsx).
export default function DispatchHome() {
  const { can } = useAuth();
  const router = useRouter();
  const { data: d, error, loading, refreshing, refresh, reload } = useLoader(async () => (await dashboard.dispatch()).data, ['trips', 'vehicles', 'drivers', 'maintenance']);

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }

  const k = d?.kpis || {};
  const newTrip = can('trips.create') ? () => router.push('/trip/form') : null;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
      <PageHeader eyebrow="Dispatch" title="Dispatch dashboard" subtitle="Today's trips, assignments and free capacity" />
      <ErrorBanner message={error ? `Failed to load the dispatch dashboard. ${error}` : null} onRetry={reload} />

      {newTrip ? <Button title="New trip request" icon={Plus} onPress={newTrip} style={{ marginBottom: 16 }} /> : null}

      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <MetricCard label="Trips today" value={k.tripsToday} icon={CalendarDays} accent="sky" description="Scheduled to start today" />
        <MetricCard label="Unassigned" value={k.unassigned} icon={CircleDashed} accent="amber" description="Need a vehicle or driver" />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <MetricCard label="Assigned" value={k.assigned} icon={Route} accent="indigo" description="Assigned or accepted" />
        <MetricCard label="On the road" value={k.onRoad} icon={Navigation} accent="teal" description="In progress or paused" />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 18 }}>
        <MetricCard label="Free vehicles" value={k.availableVehicles} icon={CarFront} accent="green" description="Available for the rest of today" />
        <MetricCard label="Free drivers" value={k.availableDrivers} icon={UserRoundCheck} accent="green" description="Available for the rest of today" />
      </View>

      <Panel title="Waiting for assignment" subtitle="Oldest first" icon={CircleDashed} iconColor="#fcd34d" bodyStyle={null}>
        <TripList trips={d?.unassigned} icon={CircleDashed} emptyTitle="All trips assigned" emptyText="Trips missing a vehicle or driver will appear here." />
      </Panel>

      <Panel title="Today's schedule" subtitle="All trips starting today" icon={CalendarDays} bodyStyle={null}>
        <TripList trips={d?.todaySchedule} emptyTitle="Nothing scheduled today" emptyText="Trips scheduled to start today will be listed here." />
      </Panel>
    </Screen>
  );
}
