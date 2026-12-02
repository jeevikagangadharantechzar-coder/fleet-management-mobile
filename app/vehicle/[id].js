import { RefreshControl, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Banknote, CarFront, FileText, Fuel, Gauge, IdCard, Package, Users, Wrench } from 'lucide-react-native';
import { fleet } from '../../src/api';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import RecentTrips from '../../src/components/RecentTrips';
import { Badge, EmptyState, ErrorBanner, InfoRow, Loading, Panel, Text } from '../../src/components/ui';
import { colors, fonts, liveStatusMeta } from '../../src/theme';
import { formatDate, formatMoney } from '../../src/utils/format';

const DOC_STATE = { valid: { label: 'Valid', badge: 'green' }, expiring: { label: 'Expiring soon', badge: 'yellow' }, expired: { label: 'Expired', badge: 'red' }, invalid: { label: 'Invalid', badge: 'red' } };

export default function VehicleDetail() {
  const { id } = useLocalSearchParams();
  const { data: v, error, loading, refreshing, refresh, reload } = useLoader(async () => (await fleet.vehicle(id)).data, ['vehicles', 'trips', 'maintenance']);

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }
  if (!v) {
    return (
      <Screen>
        <ErrorBanner message={error || 'Vehicle not found.'} onRetry={reload} />
      </Screen>
    );
  }

  const meta = liveStatusMeta(v.liveStatus || v.status);
  const kmToService = v.nextServiceKm != null && v.currentOdometer != null ? v.nextServiceKm - v.currentOdometer : null;

  return (
    <>
      <Stack.Screen options={{ title: v.registrationNumber }} />
      <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
        <ErrorBanner message={error} onRetry={reload} />

        <Panel>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2, color: colors.accent, textTransform: 'uppercase', marginBottom: 4 }}>{v.registrationNumber}</Text>
              <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>{v.name}</Text>
              <Text variant="muted" style={{ marginTop: 2 }}>{v.type}</Text>
            </View>
            <Badge label={meta.label} color={meta.badge} />
          </View>
          {v.serviceDue ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
              <Wrench size={14} color="#fcd34d" />
              <Text variant="faint" style={{ color: '#fcd34d' }}>Service is due</Text>
            </View>
          ) : null}
        </Panel>

        <Panel title="Specifications" icon={CarFront} bodyStyle={{ paddingHorizontal: 16 }}>
          <InfoRow icon={Users} label="Seats" value={v.capacity} />
          <InfoRow icon={Package} label="Cargo" value={v.cargoCapacityKg ? `${v.cargoCapacityKg} kg` : null} />
          <InfoRow icon={IdCard} label="Licence needed" value={v.requiredLicenceClass || 'Any'} />
          <InfoRow icon={Gauge} label="Odometer" value={v.currentOdometer != null ? `${v.currentOdometer} km` : null} />
          <InfoRow icon={Wrench} label="Next service" value={v.nextServiceKm != null ? `${v.nextServiceKm} km${kmToService != null ? ` (${kmToService > 0 ? `in ${kmToService} km` : 'overdue'})` : ''}` : null} />
          <InfoRow icon={Fuel} label="Efficiency" value={v.fuelEfficiencyKmpl ? `${v.fuelEfficiencyKmpl} km/l` : null} />
          <InfoRow icon={Banknote} label="Approved costs" value={formatMoney(v.approvedExpenses || 0)} last />
        </Panel>

        <Panel title="Documents" icon={FileText} bodyStyle={null}>
          {v.documents?.length ? (
            v.documents.map((doc, i) => {
              const st = DOC_STATE[doc.state] || (doc.isValid === false ? DOC_STATE.invalid : DOC_STATE.valid);
              return (
                <View key={doc._id || i} style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 }, i < v.documents.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line }]}>
                  <View style={{ flex: 1 }}>
                    <Text variant="medium">{doc.documentType}</Text>
                    <Text variant="faint" style={{ marginTop: 2 }}>
                      {doc.documentNumber ? `${doc.documentNumber} · ` : ''}
                      {doc.expiryDate ? `expires ${formatDate(doc.expiryDate)}` : 'no expiry'}
                    </Text>
                  </View>
                  <Badge label={st.label} color={st.badge} />
                </View>
              );
            })
          ) : (
            <EmptyState icon={FileText} title="No documents recorded" />
          )}
        </Panel>

        <RecentTrips trips={v.recentTrips} />
      </Screen>
    </>
  );
}
