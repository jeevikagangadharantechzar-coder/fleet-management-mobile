import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, Car, House, Receipt, User } from 'lucide-react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { appMode } from '../../src/roles';
import { tabIcon, tabScreenOptions, useUnreadBadge } from '../../src/navigation';

// Driver app tabs.
export default function DriverTabsLayout() {
  const { user, can } = useAuth();
  const insets = useSafeAreaInsets();
  const badge = useUnreadBadge(!!user);

  if (!user) return <Redirect href="/login" />;
  if (appMode(can) === 'dispatch') return <Redirect href="/(dispatch)" />;

  return (
    <Tabs screenOptions={tabScreenOptions(insets)}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarLabel: 'Home', tabBarIcon: tabIcon(House) }} />
      <Tabs.Screen name="trips" options={{ title: 'My Trips', tabBarIcon: tabIcon(Car) }} />
      <Tabs.Screen name="expenses" options={{ title: 'Expenses', tabBarIcon: tabIcon(Receipt) }} />
      <Tabs.Screen name="alerts" options={{ title: 'Notifications', tabBarLabel: 'Alerts', tabBarIcon: tabIcon(Bell), tabBarBadge: badge }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon(User) }} />
    </Tabs>
  );
}
