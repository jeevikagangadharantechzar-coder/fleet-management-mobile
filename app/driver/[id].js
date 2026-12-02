import { Linking, RefreshControl, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar, CircleCheck, IdCard, Mail, MapPin, Phone, Route, ShieldAlert } from 'lucide-react-native';
import { fleet } from '../../src/api';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import MetricCard from '../../src/components/MetricCard';
import RecentTrips from '../../src/components/RecentTrips';
import { Badge, Chip, ErrorBanner, InfoRow, Loading, Panel, Text } from '../../src/components/ui';
import { colors, fonts, liveStatusMeta } from '../../src/theme';
import { daysUntil, formatDate } from '../../src/utils/format';

export default function DriverDetail() {
  const { id } = useLocalSearchParams();
  const { data: d, error, loading, refreshing, refresh, reload } = useLoader(async () => (await fleet.driver(id)).data, ['drivers', 'trips']);

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }
  if (!d) {
    return (
      <Screen>
        <ErrorBanner message={error || 'Driver not found.'} onRetry={reload} />
      </Screen>
    );
  }

  const meta = liveStatusMeta(d.liveStatus || d.status);
  const days = daysUntil(d.licenseExpiryDate);
  const initials = (d.fullName || '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <>
      <Stack.Screen options={{ title: d.fullName }} />
      <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
        <ErrorBanner message={error} onRetry={reload} />

        <Panel>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <LinearGradient colors={[colors.accent, colors.accent2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.abyss }}>{initials}</Text>
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>{d.fullName}</Text>
              <Text variant="muted">{d.user?.email || 'No app account linked'}</Text>
            </View>
            <Badge label={meta.label} color={meta.badge} />
          </View>
          {d.phone ? (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Chip label="Call driver" icon={Phone} onPress={() => Linking.openURL(`tel:${d.phone}`)} />
            </View>
          ) : null}
        </Panel>

        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 14 }}>
          <MetricCard label="Completed trips" value={d.completedTrips || 0} icon={CircleCheck} accent="green" />
          <MetricCard label="Distance driven" value={`${d.totalKm || 0} km`} icon={Route} accent="sky" />
        </View>

        <Panel title="Licence" icon={IdCard} iconColor={days != null && days < 30 ? '#fcd34d' : colors.accent} bodyStyle={{ paddingHorizontal: 16 }}>
          <InfoRow icon={IdCard} label="Number" value={d.licenseNumber} />
          <InfoRow icon={ShieldAlert} label="Classes" value={(d.licenseClass || []).join(', ')} />
          <InfoRow
            icon={Calendar}
            label="Valid until"
            value={d.licenseExpiryDate ? `${formatDate(d.licenseExpiryDate)}${days != null ? (days < 0 ? ' · expired' : ` · ${days} days left`) : ''}` : null}
            last
          />
        </Panel>

        <Panel title="Contact" icon={Phone} bodyStyle={{ paddingHorizontal: 16 }}>
          <InfoRow icon={Phone} label="Phone" value={d.phone} onPress={d.phone ? () => Linking.openURL(`tel:${d.phone}`) : undefined} />
          <InfoRow icon={Mail} label="Email" value={d.user?.email} />
          <InfoRow icon={MapPin} label="Address" value={d.address} />
          <InfoRow icon={Phone} label="Emergency" value={d.emergencyContact} last />
        </Panel>

        <RecentTrips trips={d.recentTrips} />
      </Screen>
    </>
  );
}
