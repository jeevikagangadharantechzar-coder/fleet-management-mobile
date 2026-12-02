import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { notifications } from './api';
import { onSocket } from './realtime';
import { colors, fonts } from './theme';

/** Tab bar look shared by the driver and dispatcher apps (sits above the phone's navigation bar). */
export function tabScreenOptions(insets) {
  return {
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.faint,
    tabBarStyle: {
      backgroundColor: colors.sidebar,
      borderTopColor: colors.line,
      borderTopWidth: 1,
      height: 62 + insets.bottom,
      paddingTop: 6,
      paddingBottom: Math.max(insets.bottom, 8),
    },
    tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
    tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.abyss, fontFamily: fonts.bold, fontSize: 10 },
    headerStyle: { backgroundColor: colors.abyss, borderBottomWidth: 1, borderBottomColor: colors.line },
    headerShadowVisible: false,
    headerTintColor: colors.ink,
    headerTitleStyle: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
    sceneStyle: { backgroundColor: colors.abyss },
  };
}

export const tabIcon =
  (Icon) =>
  ({ color, focused }) => <Icon size={22} color={color} strokeWidth={focused ? 2.3 : 1.8} />;

/** Unread notification count, kept live over the socket. Returns a tab badge value. */
export function useUnreadBadge(enabled) {
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(() => {
    notifications
      .list(1)
      .then((r) => setUnread(r.unreadCount || 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    refresh();
    const offs = [
      onSocket('notification:new', () => setUnread((n) => n + 1)),
      onSocket('notification:read', ({ unreadCount } = {}) => (typeof unreadCount === 'number' ? setUnread(unreadCount) : refresh())),
      onSocket('notification:read-all', () => setUnread(0)),
    ];
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    return () => {
      offs.forEach((off) => off());
      sub.remove();
    };
  }, [enabled, refresh]);

  return unread > 0 ? (unread > 99 ? '99+' : unread) : undefined;
}
