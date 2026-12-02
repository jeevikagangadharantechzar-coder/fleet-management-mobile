import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Badge, Text } from './ui';
import { colors } from '../theme';
import { tripStatusMeta } from '../theme';
import { formatDateTime } from '../utils/format';

/**
 * One trip row, laid out like the web dashboard TripList:
 *   TRIP-NO · title            [status]
 *   pickup → destination
 *   date · vehicle
 * Use inside a Panel (rows separated by lines) — `last` drops the bottom line.
 */
export default function TripRow({ trip, last, showDriver = false }) {
  const router = useRouter();
  const meta = tripStatusMeta(trip.status);
  return (
    <Pressable
      onPress={() => router.push(`/trip/${trip._id}`)}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 16, paddingVertical: 14 },
        !last && { borderBottomWidth: 1, borderBottomColor: colors.line },
        pressed && { backgroundColor: 'rgba(255,255,255,0.03)' },
      ]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="medium" numberOfLines={1}>
          <Text variant="medium" style={{ color: colors.accent }}>
            {trip.tripNumber}
          </Text>
          {' · '}
          {trip.tripTitle}
        </Text>
        <Text variant="faint" style={{ color: colors.muted, marginTop: 3 }} numberOfLines={1}>
          {trip.pickupLocation} {'→'} {trip.destination}
        </Text>
        <Text variant="faint" style={{ marginTop: 3 }} numberOfLines={1}>
          {formatDateTime(trip.scheduledStartTime)}
          {trip.vehicle ? ` · ${trip.vehicle.registrationNumber}` : showDriver ? ' · No vehicle yet' : ''}
          {showDriver ? (trip.driver ? ` · ${trip.driver.fullName}` : ' · No driver yet') : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 8 }}>
        <Badge label={meta.label} color={meta.badge} />
        <ChevronRight size={16} color={colors.faint} />
      </View>
    </Pressable>
  );
}
