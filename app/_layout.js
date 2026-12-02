import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { AuthProvider } from '../src/auth/AuthContext';
import { colors, fonts } from '../src/theme';

// Header style shared by every stacked screen (dark bar like the web top bar).
const stackHeader = {
  headerStyle: { backgroundColor: colors.abyss },
  headerShadowVisible: false,
  headerTintColor: colors.ink,
  headerTitleStyle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  headerBackButtonDisplayMode: 'minimal',
  contentStyle: { backgroundColor: colors.abyss },
};

export default function RootLayout() {
  // Same typefaces as the web app: Inter for text, Space Grotesk for headings and numbers.
  const [loaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });

  if (!loaded && !fontError) return <View style={{ flex: 1, backgroundColor: colors.abyss }} />;

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.abyss }}>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack screenOptions={stackHeader}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(dispatch)" options={{ headerShown: false }} />
          <Stack.Screen name="trip/[id]" options={{ title: 'Trip' }} />
          <Stack.Screen name="trip/form" options={{ title: 'New trip request' }} />
          <Stack.Screen name="trip/assign" options={{ title: 'Assign trip' }} />
          <Stack.Screen name="vehicle/[id]" options={{ title: 'Vehicle' }} />
          <Stack.Screen name="driver/[id]" options={{ title: 'Driver' }} />
          <Stack.Screen name="expense/new" options={{ title: 'Submit expense' }} />
          <Stack.Screen name="expense/[id]" options={{ title: 'Expense' }} />
          <Stack.Screen name="change-password" options={{ title: 'Change password' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
