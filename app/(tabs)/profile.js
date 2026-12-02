import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { KeyRound, LogOut, Mail, Phone, Server, ShieldCheck } from 'lucide-react-native';
import { useAuth } from '../../src/auth/AuthContext';
import Screen from '../../src/components/Screen';
import { Button, InfoRow, PageHeader, Panel, Text } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';
import { API_URL } from '../../src/config';

export default function Profile() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const initials = (user?.name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need your password to sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);

  return (
    <Screen>
      <PageHeader eyebrow="Account" title="My profile" />

      <Panel>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {/* Avatar like the web top bar: accent → indigo gradient with initials */}
          <LinearGradient
            colors={[colors.accent, colors.accent2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.abyss }}>{initials}</Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>{user?.name}</Text>
            <Text variant="muted">{user?.roleName || 'Driver'}</Text>
          </View>
        </View>
      </Panel>

      <Panel title="Contact" icon={ShieldCheck} bodyStyle={{ paddingHorizontal: 16 }}>
        <InfoRow icon={Mail} label="Email" value={user?.email} />
        <InfoRow icon={Phone} label="Phone" value={user?.phone} last />
      </Panel>

      <View style={{ gap: 12, marginTop: 4 }}>
        <Button title="Change password" icon={KeyRound} variant="secondary" onPress={() => router.push('/change-password')} />
        <Button title="Sign out" icon={LogOut} variant="danger" onPress={confirmSignOut} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 28 }}>
        <Server size={12} color={colors.faint} />
        <Text variant="faint" style={{ fontSize: 11 }}>{API_URL}</Text>
      </View>
    </Screen>
  );
}
