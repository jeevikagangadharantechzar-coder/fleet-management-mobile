import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, CalendarDays, CarFront, Compass, LayoutDashboard, User } from 'lucide-react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { appMode } from '../../src/roles';
import { tabIcon, tabScreenOptions, useUnreadBadge } from '../../src/navigation';

// Dispatcher app tabs — mirrors the web sidebar for this role
// (Dashboard, Trip Management, Trip Schedule, Vehicles/Drivers, Notifications).
export default function DispatchTabsLayout() {
  const { user, can } = useAuth();
  const insets = useSafeAreaInsets();
  const badge = useUnreadBadge(!!user);

  if (!user) return <Redirect href="/login" />;
  if (appMode(can) !== 'dispatch') return <Redirect href="/(tabs)" />;

  const showFleet = can('vehicles.view') || can('drivers.view');

  return (
    <Tabs screenOptions={tabScreenOptions(insets)}>
      <Tabs.Screen name="index" options={{ title: 'Dispatch', tabBarLabel: 'Home', tabBarIcon: tabIcon(LayoutDashboard) }} />
      <Tabs.Screen name="trips" options={{ title: 'Trip Management', tabBarLabel: 'Trips', tabBarIcon: tabIcon(Compass) }} />
      <Tabs.Screen name="schedule" options={{ title: 'Trip Schedule', tabBarLabel: 'Schedule', tabBarIcon: tabIcon(CalendarDays) }} />
      <Tabs.Screen name="fleet" options={{ title: 'Fleet', tabBarIcon: tabIcon(CarFront), href: showFleet ? undefined : null }} />
      <Tabs.Screen name="alerts" options={{ title: 'Notifications', tabBarLabel: 'Alerts', tabBarIcon: tabIcon(Bell), tabBarBadge: badge }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon(User) }} />
    </Tabs>
  );
}
