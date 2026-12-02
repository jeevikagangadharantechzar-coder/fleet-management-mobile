import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CarFront, ChevronRight, IdCard, Search } from 'lucide-react-native';
import { fleet } from '../../src/api';
import { useAuth } from '../../src/auth/AuthContext';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import { Badge, Chip, EmptyState, ErrorBanner, Field, Loading, PageHeader, Panel, Text } from '../../src/components/ui';
import { colors, liveStatusMeta } from '../../src/theme';

// Vehicles and Drivers (read-only for dispatchers), like the web Fleet pages.
export default function Fleet() {
  const { can } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState(can('vehicles.view') ? 'vehicles' : 'drivers');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const { data, error, loading, refreshing, refresh, reload } = useLoader(
    async () => {
      const q = { limit: 100, search: query || undefined, status: status || undefined };
      const r = tab === 'vehicles' ? await fleet.vehicles(q) : await fleet.drivers(q);
      return { items: r.data, total: r.meta?.total ?? r.data.length };
    },
    ['vehicles', 'drivers', 'trips', 'maintenance'],
    `${tab}|${query}|${status}`,
  );

  const switchTab = (t) => {
    setTab(t);
    setStatus('');
  };

  const statuses = tab === 'vehicles' ? ['', 'available', 'assigned', 'on_trip', 'under_maintenance', 'inactive'] : ['', 'available', 'assigned', 'on_trip', 'on_leave', 'inactive'];
  const items = data?.items || [];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
      <PageHeader eyebrow="Fleet" title={tab === 'vehicles' ? 'Vehicles' : 'Drivers'} subtitle="Live availability, documents and licences" />

      {can('vehicles.view') && can('drivers.view') ? (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          <Chip label="Vehicles" icon={CarFront} active={tab === 'vehicles'} onPress={() => switchTab('vehicles')} />
          <Chip label="Drivers" icon={IdCard} active={tab === 'drivers'} onPress={() => switchTab('drivers')} />
        </View>
      ) : null}

      <Field
        icon={Search}
        placeholder={tab === 'vehicles' ? 'Search registration, model, type...' : 'Search name, phone, licence...'}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
        style={{ marginBottom: 10 }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {statuses.map((st) => (
          <Chip key={st || 'all'} label={st ? liveStatusMeta(st).label : 'All'} active={status === st} onPress={() => setStatus(st)} />
        ))}
      </View>

      <ErrorBanner message={error} onRetry={reload} />

      <Panel title={tab === 'vehicles' ? 'Vehicles' : 'Drivers'} subtitle={loading ? 'Loading…' : `${data?.total ?? 0} total`} icon={tab === 'vehicles' ? CarFront : IdCard} bodyStyle={null}>
        {loading ? (
          <View style={{ paddingVertical: 30 }}>
            <Loading />
          </View>
        ) : items.length ? (
          items.map((x, i) => {
            const meta = liveStatusMeta(x.liveStatus || x.status);
            const isVehicle = tab === 'vehicles';
            return (
              <Pressable
                key={x._id}
                onPress={() => router.push(isVehicle ? `/vehicle/${x._id}` : `/driver/${x._id}`)}
                style={({ pressed }) => [
                  { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 14 },
                  i < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line },
                  pressed && { backgroundColor: 'rgba(255,255,255,0.03)' },
                ]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="medium" numberOfLines={1}>
                    {isVehicle ? (
                      <>
                        <Text variant="medium" style={{ color: colors.accent }}>
                          {x.registrationNumber}
                        </Text>
                        {` · ${x.name}`}
                      </>
                    ) : (
                      x.fullName
                    )}
                  </Text>
                  <Text variant="faint" style={{ color: colors.muted, marginTop: 3 }} numberOfLines={1}>
                    {isVehicle
                      ? [x.type, x.capacity ? `${x.capacity} seats` : null, x.currentOdometer != null ? `${x.currentOdometer} km` : null].filter(Boolean).join(' · ')
                      : [x.phone, (x.licenseClass || []).join(', ')].filter(Boolean).join(' · ')}
                  </Text>
                  {isVehicle && x.serviceDue ? (
                    <Text variant="faint" style={{ color: '#fcd34d', marginTop: 3 }}>
                      Service due
                    </Text>
                  ) : null}
                  {!isVehicle && x.licenceState && x.licenceState !== 'valid' ? (
                    <Text variant="faint" style={{ color: x.licenceState === 'expired' ? '#fca5a5' : '#fcd34d', marginTop: 3 }}>
                      Licence {x.licenceState}
                    </Text>
                  ) : null}
                </View>
                <Badge label={meta.label} color={meta.badge} />
                <ChevronRight size={16} color={colors.faint} />
              </Pressable>
            );
          })
        ) : (
          <EmptyState icon={tab === 'vehicles' ? CarFront : IdCard} title={`No ${tab} found`} text={query || status ? 'Try another search or status.' : undefined} />
        )}
      </Panel>
    </Screen>
  );
}
