import { useEffect } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { useNavigation, useRouter } from 'expo-router';
import { BellOff, CheckCheck, Trash2 } from 'lucide-react-native';
import { notifications } from '../../src/api';
import { useLoader } from '../../src/hooks';
import { onSocket } from '../../src/realtime';
import Screen from '../../src/components/Screen';
import { EmptyState, ErrorBanner, Loading, PageHeader, Panel, Text } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';
import { timeAgo } from '../../src/utils/format';

export default function Alerts() {
  const router = useRouter();
  const navigation = useNavigation();
  const { data, error, loading, refreshing, refresh, reload, setData } = useLoader(async () => (await notifications.list(50)).notifications);

  // New notifications arrive live over the socket.
  useEffect(() => onSocket('notification:new', (n) => setData((list) => [n, ...(list || [])])), [setData]);

  const markAll = async () => {
    try {
      await notifications.markAllRead();
      setData((list) => (list || []).map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      Alert.alert('Could not update', err.message);
    }
  };

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={markAll} hitSlop={10} style={{ marginRight: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <CheckCheck size={16} color={colors.accent} />
          <Text style={{ color: colors.accent, fontFamily: fonts.semibold, fontSize: 13 }}>Mark all read</Text>
        </Pressable>
      ),
    });
  });

  const open = (n) => {
    if (!n.isRead) {
      setData((list) => list.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      notifications.markRead(n._id).catch(() => {});
    }
    if (n.entityType === 'trip' && n.entityId) router.push(`/trip/${n.entityId}`);
    else if (n.entityType === 'expense' && n.entityId) router.push(`/expense/${n.entityId}`);
  };

  const remove = (n) =>
    Alert.alert('Delete notification?', n.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await notifications.remove(n._id);
            setData((list) => list.filter((x) => x._id !== n._id));
          } catch (err) {
            Alert.alert('Could not delete', err.message);
          }
        },
      },
    ]);

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }

  const list = data || [];
  const unread = list.filter((n) => !n.isRead).length;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
      <PageHeader eyebrow="Inbox" title="Notifications & Alerts" subtitle="Dispatch assignments and approval updates." />
      <ErrorBanner message={error} onRetry={reload} />

      <Panel title={unread ? `${unread} unread` : 'All caught up'} subtitle="Tap a notification to open it" bodyStyle={null}>
        {list.length ? (
          list.map((n, i) => (
            <Pressable
              key={n._id}
              onPress={() => open(n)}
              style={({ pressed }) => [
                { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 14 },
                i < list.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line },
                !n.isRead && { backgroundColor: 'rgba(56,189,248,0.05)' },
                pressed && { backgroundColor: 'rgba(255,255,255,0.04)' },
              ]}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  marginTop: 6,
                  marginRight: 12,
                  backgroundColor: n.isRead ? 'transparent' : colors.accent,
                  shadowColor: colors.accent,
                  shadowOpacity: n.isRead ? 0 : 0.9,
                  shadowRadius: 6,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text variant={n.isRead ? 'medium' : 'title'}>{n.title}</Text>
                <Text variant="muted" style={{ marginTop: 3, lineHeight: 18 }}>
                  {n.message}
                </Text>
                <Text variant="faint" style={{ marginTop: 6 }}>
                  {timeAgo(n.createdAt)}
                </Text>
              </View>
              <Pressable onPress={() => remove(n)} hitSlop={10} style={{ padding: 2 }}>
                <Trash2 size={16} color={colors.faint} />
              </Pressable>
            </Pressable>
          ))
        ) : (
          <EmptyState icon={BellOff} title="No notifications" text="Trip assignments and expense decisions will show up here." />
        )}
      </Panel>
    </Screen>
  );
}
