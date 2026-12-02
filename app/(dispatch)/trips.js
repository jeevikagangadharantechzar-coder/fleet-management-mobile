import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Compass, Plus, Search } from 'lucide-react-native';
import { tripAdmin } from '../../src/api';
import { useAuth } from '../../src/auth/AuthContext';
import { onSocket } from '../../src/realtime';
import { AmbientBackground } from '../../src/components/Screen';
import TripRow from '../../src/components/TripRow';
import { Button, Chip, EmptyState, ErrorBanner, Field, PageHeader, Text } from '../../src/components/ui';
import { colors } from '../../src/theme';

// Status filter — same options as the web Trip Management page.
const STATUSES = ['', 'Requested', 'Pending Approval', 'Assigned', 'Accepted', 'In Progress', 'Paused', 'Completed', 'Closed', 'Cancelled', 'Rejected'];
const PAGE = 20;

export default function TripManagement() {
  const { can } = useAuth();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState(''); // debounced search
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const reqId = useRef(0);

  // Wait until typing pauses before searching.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(
    async (nextPage = 1, mode = 'replace') => {
      const id = ++reqId.current;
      if (mode === 'more') setMore(true);
      if (mode === 'refresh') setRefreshing(true);
      try {
        const r = await tripAdmin.list({ page: nextPage, limit: PAGE, search: query || undefined, status: status || undefined });
        if (id !== reqId.current) return; // a newer search already answered
        setRows((prev) => (nextPage === 1 ? r.trips : [...prev, ...r.trips]));
        setPage(r.pagination.page);
        setPages(r.pagination.pages);
        setTotal(r.pagination.total);
        setError(null);
      } catch (err) {
        if (id === reqId.current) setError(err.message);
      } finally {
        if (id === reqId.current) {
          setLoading(false);
          setMore(false);
          setRefreshing(false);
        }
      }
    },
    [query, status],
  );

  useEffect(() => {
    setLoading(true);
    load(1);
  }, [load]);

  // Reload when coming back to the tab and when trips change on the server.
  useFocusEffect(
    useCallback(() => {
      load(1);
    }, [load]),
  );
  useEffect(() => onSocket('data:changed', ({ entity } = {}) => entity === 'trips' && load(1)), [load]);

  const header = (
    <View>
      <PageHeader eyebrow="Trips" title="Trip Management" subtitle="Schedule, assign, track, and review fleet missions" />
      {can('trips.create') ? <Button title="New trip request" icon={Plus} onPress={() => router.push('/trip/form')} style={{ marginBottom: 14 }} /> : null}
      <Field icon={Search} placeholder="Search trip number, client, route..." value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} style={{ marginBottom: 10 }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginBottom: 12 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {STATUSES.map((st) => (
          <Chip key={st || 'all'} label={st || 'All statuses'} active={status === st} onPress={() => setStatus(st)} />
        ))}
      </ScrollView>
      <ErrorBanner message={error} onRetry={() => load(1)} />
      {!loading ? <Text variant="faint" style={{ marginBottom: 8 }}>{total} trip{total === 1 ? '' : 's'}</Text> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.abyss }}>
      <AmbientBackground />
      <FlatList
        data={loading ? [] : rows}
        keyExtractor={(t) => t._id}
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        renderItem={({ item, index }) => (
          // Rows sit on one continuous panel, like the web table
          <View
            style={{
              backgroundColor: colors.surface,
              borderLeftWidth: 1,
              borderRightWidth: 1,
              borderColor: colors.line,
              borderTopWidth: index === 0 ? 1 : 0,
              borderTopLeftRadius: index === 0 ? 16 : 0,
              borderTopRightRadius: index === 0 ? 16 : 0,
              borderBottomWidth: index === rows.length - 1 ? 1 : 0,
              borderBottomLeftRadius: index === rows.length - 1 ? 16 : 0,
              borderBottomRightRadius: index === rows.length - 1 ? 16 : 0,
              overflow: 'hidden',
            }}
          >
            <TripRow trip={item} showDriver last={index === rows.length - 1} />
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
          ) : error ? null : (
            <EmptyState icon={Compass} title="No trips found" text={query || status ? 'Try another search or status.' : 'Trip requests will appear here.'} />
          )
        }
        ListFooterComponent={
          !loading && page < pages ? (
            <Button title={more ? 'Loading…' : `Load more (${rows.length} of ${total})`} variant="secondary" loading={more} onPress={() => load(page + 1, 'more')} style={{ marginTop: 14 }} />
          ) : null
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh')} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}
      />
    </View>
  );
}
