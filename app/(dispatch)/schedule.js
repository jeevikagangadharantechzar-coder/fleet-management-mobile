import { useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { tripAdmin } from '../../src/api';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import TripRow from '../../src/components/TripRow';
import { Button, EmptyState, ErrorBanner, Loading, PageHeader, Panel, Text } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a, b) => a.toDateString() === b.toDateString();

// Same as the web Trip Schedule: every trip planned to start on the selected day.
export default function Schedule() {
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const { data, error, loading, refreshing, refresh, reload } = useLoader(
    async () => (await tripAdmin.schedule(day.toISOString(), new Date(addDays(day, 1).getTime() - 1).toISOString())).trips,
    ['trips', 'vehicles', 'drivers'],
    day.getTime(),
  );

  const isToday = sameDay(day, new Date());
  const longDate = day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const trips = data || [];

  // A week strip around the selected day for quick jumps.
  const week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 3));

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
      <PageHeader eyebrow="Trips" title="Trip Schedule" subtitle="Every trip planned to start on the selected day, with its vehicle and driver." />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Button icon={ChevronLeft} variant="secondary" size="sm" onPress={() => setDay((d) => addDays(d, -1))} />
        <Button title="Today" variant="secondary" size="sm" disabled={isToday} onPress={() => setDay(startOfDay(new Date()))} />
        <Button icon={ChevronRight} variant="secondary" size="sm" onPress={() => setDay((d) => addDays(d, 1))} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
          <CalendarDays size={14} color={colors.accent} />
          <Text variant="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
            {longDate}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 16 }}>
        {week.map((d) => {
          const active = sameDay(d, day);
          const today = sameDay(d, new Date());
          return (
            <Pressable
              key={d.toISOString()}
              onPress={() => setDay(d)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 8,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: active ? 'rgba(56,189,248,0.5)' : colors.line,
                backgroundColor: active ? 'rgba(56,189,248,0.12)' : colors.surface,
              }}
            >
              <Text style={{ fontFamily: fonts.medium, fontSize: 10, color: active ? '#7dd3fc' : colors.faint, textTransform: 'uppercase' }}>
                {d.toLocaleDateString(undefined, { weekday: 'short' })}
              </Text>
              <Text style={{ fontFamily: fonts.display, fontSize: 16, color: active ? colors.ink : colors.muted, marginTop: 2 }}>{d.getDate()}</Text>
              {today ? <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.accent, marginTop: 3 }} /> : <View style={{ height: 7 }} />}
            </Pressable>
          );
        })}
      </View>

      <ErrorBanner message={error ? `Failed to load schedule. ${error}` : null} onRetry={reload} />

      <Panel title={isToday ? "Today's trips" : 'Trips this day'} subtitle={loading ? 'Loading…' : `${trips.length} trip${trips.length === 1 ? '' : 's'}`} icon={CalendarDays} bodyStyle={null}>
        {loading ? (
          <View style={{ paddingVertical: 30 }}>
            <Loading />
          </View>
        ) : trips.length ? (
          trips.map((t, i) => <TripRow key={t._id} trip={t} showDriver last={i === trips.length - 1} />)
        ) : (
          <EmptyState icon={CalendarDays} title="Nothing scheduled" text="No trips are planned to start on this day." />
        )}
      </Panel>
    </Screen>
  );
}
