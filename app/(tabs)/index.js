import { RefreshControl, View } from 'react-native';
import { BellRing, CalendarCheck, CircleCheck, Clock, IdCard, Navigation, Trophy, UserX } from 'lucide-react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { dashboard } from '../../src/api';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import MetricCard from '../../src/components/MetricCard';
import TripRow from '../../src/components/TripRow';
import { EmptyState, ErrorBanner, Loading, PageHeader, Panel, Text } from '../../src/components/ui';
import { colors } from '../../src/theme';
import { daysUntil, formatDate } from '../../src/utils/format';

function TripList({ trips, emptyTitle, emptyText }) {
  if (!trips?.length) return <EmptyState icon={Clock} title={emptyTitle} text={emptyText} />;
  return trips.map((t, i) => <TripRow key={t._id} trip={t} last={i === trips.length - 1} />);
}

// Same content as the web Driver dashboard (pages/dashboard/DriverDashboard.jsx).
export default function Home() {
  const { user } = useAuth();
  const { data: d, error, loading, refreshing, refresh, reload } = useLoader(async () => (await dashboard.driver()).data, ['trips', 'expenses']);

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }

  const firstName = d?.driver?.fullName?.split(' ')[0] || user?.name?.split(' ')[0];
  const header = <PageHeader eyebrow="My driving" title={firstName ? `Hello, ${firstName}` : 'Driver dashboard'} subtitle="Your trips and schedule" />;

  if (d && !d.linked) {
    return (
      <Screen>
        {header}
        <Panel bodyStyle={null}>
          <EmptyState
            icon={UserX}
            title="No driver profile linked"
            text="Your account isn't linked to a driver record yet. Ask a fleet administrator to register you as a driver."
          />
        </Panel>
      </Screen>
    );
  }

  const k = d?.kpis || {};
  const licenceDays = d?.driver ? daysUntil(d.driver.licenseExpiryDate) : null;
  const needsResponse = d ? [...(d.activeTrip ? [d.activeTrip] : []), ...(d.pending || [])] : [];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
      {header}
      <ErrorBanner message={error} onRetry={reload} />

      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <MetricCard label="Waiting for you" value={k.pendingAcceptance} icon={BellRing} accent="amber" description="Assigned trips to accept" />
        <MetricCard label="On the road" value={k.active} icon={Navigation} accent="teal" description="In progress or paused" />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <MetricCard label="Upcoming" value={k.upcoming} icon={CalendarCheck} accent="indigo" description="Accepted, not started" />
        <MetricCard label="Completed today" value={k.completedToday} icon={CircleCheck} accent="green" description="Finished since midnight" />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 18 }}>
        <MetricCard label="Completed in total" value={k.completedTotal} icon={Trophy} accent="sky" description="All your finished trips" />
      </View>

      <Panel title="Needs your response" subtitle="Accept or decline in My Trips" icon={BellRing} iconColor="#fcd34d" bodyStyle={null}>
        <TripList trips={needsResponse} emptyTitle="You're all caught up" emptyText="New trip assignments will appear here." />
      </Panel>

      <Panel title="Upcoming trips" subtitle="Accepted and scheduled" icon={CalendarCheck} bodyStyle={null}>
        <TripList trips={d?.upcoming} emptyTitle="No upcoming trips" emptyText="Trips you accept will be listed here." />
      </Panel>

      {d?.driver ? (
        <Panel title="Driving licence" icon={IdCard} iconColor={licenceDays < 30 ? '#fcd34d' : colors.accent}>
          <Text>{d.driver.licenseNumber}</Text>
          <Text variant="faint" style={{ marginTop: 4, color: licenceDays < 0 ? '#fca5a5' : licenceDays < 30 ? '#fcd34d' : colors.muted }}>
            {licenceDays < 0 ? 'Expired' : 'Valid until'} {formatDate(d.driver.licenseExpiryDate)}
            {licenceDays >= 0 ? ` · ${licenceDays} days left` : ''}
          </Text>
        </Panel>
      ) : null}
    </Screen>
  );
}
