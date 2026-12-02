import { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { KeyRound, Lock } from 'lucide-react-native';
import { useAuth } from '../src/auth/AuthContext';
import Screen from '../src/components/Screen';
import { Button, ErrorBanner, Field, Panel } from '../src/components/ui';

export default function ChangePassword() {
  const { changePassword } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.current || !form.next) return setError('Fill in all fields.');
    if (form.next !== form.confirm) return setError('The new passwords do not match.');
    setBusy(true);
    setError(null);
    try {
      await changePassword(form.current, form.next);
      Alert.alert('Password changed', 'Your password was updated.');
      router.back();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Panel title="Change password" subtitle="8+ characters with upper, lower case and a number" icon={KeyRound}>
        <ErrorBanner message={error} />
        <Field label="Current password" icon={Lock} secureTextEntry value={form.current} onChangeText={set('current')} />
        <Field label="New password" icon={Lock} secureTextEntry value={form.next} onChangeText={set('next')} />
        <Field label="Confirm new password" icon={Lock} secureTextEntry value={form.confirm} onChangeText={set('confirm')} />
        <Button title="Update password" onPress={submit} loading={busy} />
      </Panel>
    </Screen>
  );
}
