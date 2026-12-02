import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Banknote, ChevronRight, CircleCheck, Hourglass, Paperclip, Receipt, Undo2 } from 'lucide-react-native';
import { expenses } from '../../src/api';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import MetricCard from '../../src/components/MetricCard';
import { Badge, Chip, EmptyState, ErrorBanner, Loading, PageHeader, Panel, Text } from '../../src/components/ui';
import { colors, expenseStatusMeta } from '../../src/theme';
import { formatDate, formatMoney } from '../../src/utils/format';

const FILTERS = ['All', 'Pending', 'Returned', 'Approved', 'Paid', 'Rejected'];

export default function Expenses() {
  const router = useRouter();
  const [filter, setFilter] = useState('All');
  const { data, error, loading, refreshing, refresh, reload } = useLoader(
    async () => {
      const r = await expenses.list({ limit: 100 });
      return { items: r.data, summary: r.meta?.summary || {} };
    },
    ['expenses', 'trips'],
  );

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }

  const items = data?.items || [];
  const sum = data?.summary || {};
  const currency = items[0]?.currency || 'INR';
  const money = (k) => formatMoney(sum[k]?.amount || 0, currency);
  const list = filter === 'All' ? items : items.filter((e) => e.status === filter);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
      <PageHeader eyebrow="Finance" title="My expenses" subtitle="Fuel, tolls and other trip costs you submitted." />
      <ErrorBanner message={error} onRetry={reload} />

      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <MetricCard label="Pending review" value={money('Pending')} icon={Hourglass} accent="amber" description={`${sum.Pending?.count || 0} expense(s)`} />
        <MetricCard label="Returned" value={money('Returned')} icon={Undo2} accent="indigo" description={`${sum.Returned?.count || 0} to correct`} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 18 }}>
        <MetricCard label="Approved" value={money('Approved')} icon={CircleCheck} accent="sky" description={`${sum.Approved?.count || 0} awaiting payment`} />
        <MetricCard label="Paid" value={money('Paid')} icon={Banknote} accent="green" description={`${sum.Paid?.count || 0} reimbursed`} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14, marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {FILTERS.map((f) => (
          <Chip key={f} label={f === 'Pending' ? 'Pending review' : f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      <Panel title="Expenses" subtitle="To add one, open a trip and tap Add expense" icon={Receipt} bodyStyle={null}>
        {list.length ? (
          list.map((e, i) => {
            const meta = expenseStatusMeta(e.status);
            return (
              <Pressable
                key={e._id}
                onPress={() => router.push(`/expense/${e._id}`)}
                style={({ pressed }) => [
                  { paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', gap: 10 },
                  i < list.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line },
                  pressed && { backgroundColor: 'rgba(255,255,255,0.03)' },
                ]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="medium" numberOfLines={1}>
                    <Text variant="medium" style={{ color: colors.accent }}>
                      {e.expenseNumber}
                    </Text>
                    {' · '}
                    {e.category}
                  </Text>
                  <Text variant="faint" style={{ color: colors.muted, marginTop: 3 }} numberOfLines={1}>
                    {e.trip?.tripNumber ? `${e.trip.tripNumber} · ` : ''}
                    {formatDate(e.expenseDate)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                    <Paperclip size={12} color={colors.faint} />
                    <Text variant="faint">{e.attachments?.length ? `${e.attachments.length} receipt(s)` : 'No receipt'}</Text>
                  </View>
                  {e.status === 'Returned' && e.reviewComment ? (
                    <Text variant="faint" style={{ color: '#c4b5fd', marginTop: 6 }} numberOfLines={2}>
                      {e.reviewComment}
                    </Text>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                  <Text style={{ fontFamily: 'SpaceGrotesk_600SemiBold', fontSize: 16, color: colors.ink }}>{formatMoney(e.amount, e.currency)}</Text>
                  <Badge label={meta.label} color={meta.badge} />
                  <ChevronRight size={16} color={colors.faint} />
                </View>
              </Pressable>
            );
          })
        ) : (
          <EmptyState icon={Receipt} title={filter === 'All' ? 'No expenses yet' : 'Nothing here'} text="Expenses you submit for your trips will appear here." />
        )}
      </Panel>
    </Screen>
  );
}
