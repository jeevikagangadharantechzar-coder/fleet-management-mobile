import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Eye, EyeOff, Lock, Mail, Truck } from 'lucide-react-native';
import { useAuth } from '../src/auth/AuthContext';
import { AmbientBackground } from '../src/components/Screen';
import { Button, EdgeLight, ErrorBanner, Field, Text } from '../src/components/ui';
import { colors, fonts } from '../src/theme';
import { API_URL } from '../src/config';

// Shown only in development builds, like the web login's demo accounts.
const DEMO = { email: 'driver@fleet.local', password: 'Demo@12345' };

export default function Login() {
  const { user, signIn, notice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  if (user) return <Redirect href="/" />; // index picks the driver or dispatch app

  const submit = async () => {
    const errs = {};
    if (!email.trim()) errs.email = 'Email is required';
    if (!password) errs.password = 'Password is required';
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim().toLowerCase(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.abyss }}>
      <AmbientBackground />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
            {/* Brand */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 28, paddingHorizontal: 4 }}>
              <LinearGradient
                colors={['rgba(56,189,248,0.25)', 'rgba(99,102,241,0.25)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: 'rgba(56,189,248,0.3)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Truck size={24} color="#bae6fd" />
              </LinearGradient>
              <View>
                <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>FleetPro</Text>
                <Text style={{ fontFamily: fonts.medium, fontSize: 10, letterSpacing: 2.2, color: colors.muted, textTransform: 'uppercase' }}>
                  Fleet Management
                </Text>
              </View>
            </View>

            <Text style={{ fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2.4, color: colors.accent, textTransform: 'uppercase', marginBottom: 8, paddingHorizontal: 4 }}>
              Driver app
            </Text>
            <Text style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: colors.ink, marginBottom: 24, paddingHorizontal: 4 }}>
              Your trips, <Text style={{ fontFamily: fonts.display, fontSize: 30, color: '#38bdf8' }}>on the road.</Text>
            </Text>

            {/* Login card */}
            <View
              style={{
                borderRadius: 24,
                borderWidth: 1,
                borderColor: colors.lineStrong,
                overflow: 'hidden',
                shadowColor: '#000',
                shadowOpacity: 0.9,
                shadowRadius: 40,
                shadowOffset: { width: 0, height: 24 },
                elevation: 10,
              }}
            >
              <LinearGradient colors={['rgba(21,34,56,0.85)', 'rgba(16,27,45,0.9)']} style={{ padding: 24 }}>
                <EdgeLight />
                <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>Sign in</Text>
                <Text variant="muted" style={{ marginTop: 6, marginBottom: 22, fontSize: 14 }}>
                  Enter your credentials to access your dashboard.
                </Text>

                <ErrorBanner message={error || notice} />

                <Field
                  label="Email address"
                  icon={Mail}
                  placeholder="you@company.com"
                  value={email}
                  onChangeText={setEmail}
                  error={fieldErrors.email}
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  autoComplete="email"
                  keyboardType="email-address"
                  textContentType="username"
                  returnKeyType="next"
                />
                <Field
                  label="Password"
                  icon={Lock}
                  placeholder="••••••••"
                  value={password}
                  onChangeText={setPassword}
                  error={fieldErrors.password}
                  secureTextEntry={!showPassword}
                  // Phone keyboards must not capitalise, autocorrect or add spaces to the password.
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={() => submit()}
                  right={
                    <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                      {showPassword ? <EyeOff size={18} color={colors.faint} /> : <Eye size={18} color={colors.faint} />}
                    </Pressable>
                  }
                />

                <Button title="Sign in" onPress={submit} loading={busy} style={{ marginTop: 6 }} />

                {__DEV__ ? (
                  <View style={{ marginTop: 22, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.line }}>
                    <Text variant="label" style={{ marginBottom: 10 }}>Demo account</Text>
                    <Pressable
                      onPress={() => {
                        setEmail(DEMO.email);
                        setPassword(DEMO.password);
                      }}
                      style={{
                        alignSelf: 'flex-start',
                        borderWidth: 1,
                        borderColor: colors.line,
                        backgroundColor: 'rgba(255,255,255,0.03)',
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                      }}
                    >
                      <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: colors.muted }}>Driver</Text>
                    </Pressable>
                  </View>
                ) : null}
              </LinearGradient>
            </View>

            <Text variant="faint" style={{ textAlign: 'center', marginTop: 24, fontSize: 11 }}>
              Server: {API_URL}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
