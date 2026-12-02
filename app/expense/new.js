import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Banknote, Fuel, Receipt, Send } from 'lucide-react-native';
import { expenses, settings } from '../../src/api';
import Screen from '../../src/components/Screen';
import ReceiptPicker from '../../src/components/ReceiptPicker';
import { Button, Chip, ErrorBanner, Field, Panel, Text } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';

const DEFAULT_CATEGORIES = ['Fuel', 'Toll', 'Parking', 'Food', 'Repairs', 'Other'];

export default function NewExpense() {
  const { tripId, tripNumber } = useLocalSearchParams();
  const router = useRouter();
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [currency, setCurrency] = useState('');
  const [form, setForm] = useState({ category: '', amount: '', fuelLitres: '', description: '' });
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const isFuel = form.category.toLowerCase() === 'fuel';

  // Categories and currency come from the company Settings (same as the web form).
  useEffect(() => {
    settings
      .get()
      .then((r) => {
        if (r.data?.expenseCategories?.length) setCategories(r.data.expenseCategories);
        setCurrency(r.data?.company?.currency || '');
      })
      .catch(() => {});
  }, []);

  const submit = async () => {
    if (!form.category) return setError('Choose a category.');
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) return setError('Enter a valid amount.');
    setBusy(true);
    setError(null);
    try {
      await expenses.submit(
        {
          trip: tripId,
          category: form.category,
          amount,
          description: form.description.trim(),
          fuelLitres: isFuel && form.fuelLitres ? Number(form.fuelLitres) : undefined,
        },
        photos,
      );
      Alert.alert('Expense submitted', 'It has been sent for review.');
      router.back();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <Screen>
        <Panel title="Trip expense" subtitle={tripNumber ? `For trip ${tripNumber}` : undefined} icon={Receipt}>
          <ErrorBanner message={error} />

          <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginBottom: 8 }}>Category</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
            {categories.map((c) => (
              <Chip key={c} label={c} active={form.category === c} onPress={() => set('category')(c)} />
            ))}
          </View>

          <Field label={`Amount${currency ? ` (${currency})` : ''}`} icon={Banknote} placeholder="0.00" keyboardType="decimal-pad" value={form.amount} onChangeText={set('amount')} />
          {isFuel ? <Field label="Fuel (litres)" icon={Fuel} placeholder="Optional" keyboardType="decimal-pad" value={form.fuelLitres} onChangeText={set('fuelLitres')} /> : null}
          <Field label="Description" placeholder="Optional details" multiline value={form.description} onChangeText={set('description')} />

          <ReceiptPicker photos={photos} onChange={setPhotos} />

          <Button title="Submit for review" icon={Send} onPress={submit} loading={busy} />
        </Panel>
      </Screen>
    </KeyboardAvoidingView>
  );
}
