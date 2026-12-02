import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, History } from 'lucide-react-native';
import { Badge, EmptyState, Panel, Text } from './ui';
import { colors, tripStatusMeta } from '../theme';
import { formatDateTime } from '../utils/format';

/** "Recent trips" panel used on the vehicle and driver screens. */
export default function RecentTrips({ trips }) {
  const router = useRouter();
  return (
    <Panel title="Recent trips" subtitle="Last 10" icon={History} bodyStyle={null}>
      {trips?.length ? (
        trips.map((t, i) => {
          const meta = tripStatusMeta(t.status);
          return (
            <Pressable
              key={t._id}
              onPress={() => router.push(`/trip/${t._id}`)}
              style={({ pressed }) => [
                { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
                i < trips.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line },
                pressed && { backgroundColor: 'rgba(255,255,255,0.03)' },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="medium" numberOfLines={1}>
                  <Text variant="medium" style={{ color: colors.accent }}>
                    {t.tripNumber}
                  </Text>
                  {` · ${t.tripTitle}`}
                </Text>
                <Text variant="faint" style={{ marginTop: 3 }}>
                  {formatDateTime(t.scheduledStartTime)}
                  {t.totalDistance ? ` · ${t.totalDistance} km` : ''}
                </Text>
              </View>
              <Badge label={meta.label} color={meta.badge} />
              <ChevronRight size={16} color={colors.faint} />
            </Pressable>
          );
        })
      ) : (
        <EmptyState icon={History} title="No trips yet" />
      )}
    </Panel>
  );
}
