import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, Switch, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Briefcase, FilePlus, MapPin, Navigation, Package, Phone, Save, StickyNote, Type, User, Users } from 'lucide-react-native';
import { settings, tripAdmin, trips } from '../../src/api';
import { useAuth } from '../../src/auth/AuthContext';
import Screen from '../../src/components/Screen';
import DateTimeField, { nextHour } from '../../src/components/DateTimeField';
import AssignPicker from '../../src/components/AssignPicker';
import { Button, ErrorBanner, Field, Loading, Panel, Text } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';

const EMPTY = { tripTitle: '', customerName: '', customerPhone: '', pickupLocation: '', destination: '', purpose: '', passengerCount: '1', cargoDescription: '', tripNotes: '' };

/**
 * New Trip Request (web CreateTripPage) — or, with ?id=, edit an existing trip (web TripFormModal).
 * A new trip can optionally get a vehicle + driver straight away (then it starts as "Assigned").
 */
export default function TripForm() {
  const { id } = useLocalSearchParams();
  const editing = !!id;
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [start, setStart] = useState(() => nextHour());
  const [end, setEnd] = useState(() => new Date(nextHour().getTime() + 2 * 3600 * 1000));
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [companyApproval, setCompanyApproval] = useState(false); // Settings → "New trips need manager approval"
  const { can } = useAuth();

  useEffect(() => {
    if (editing) return;
    settings
      .get()
      .then((r) => {
        if (r.data?.trips?.requireApproval) {
          setCompanyApproval(true);
          setRequiresApproval(true);
        }
      })
      .catch(() => {});
  }, [editing]);
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(editing);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  // Editing: load the trip into the form.
  useEffect(() => {
    if (!editing) return;
    trips
      .get(id)
      .then(({ trip }) => {
        setForm({
          tripTitle: trip.tripTitle || '',
          customerName: trip.customerName || '',
          customerPhone: trip.customerPhone || '',
          pickupLocation: trip.pickupLocation || '',
          destination: trip.destination || '',
          purpose: trip.purpose || '',
          passengerCount: String(trip.passengerCount ?? 1),
          cargoDescription: trip.cargoDescription || '',
          tripNotes: trip.tripNotes || '',
        });
        setStart(new Date(trip.scheduledStartTime));
        setEnd(new Date(trip.expectedEndTime));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [editing, id]);

  const validate = () => {
    const e = {};
    ['tripTitle', 'customerName', 'customerPhone', 'pickupLocation', 'destination', 'purpose'].forEach((k) => {
      if (!form[k].trim()) e[k] = 'Required';
    });
    if (!start) e.start = 'Required';
    if (!end) e.end = 'Required';
    if (start && end && start >= end) e.end = 'Must be after the scheduled start';
    if (form.passengerCount && !/^\d+$/.test(form.passengerCount)) e.passengerCount = 'Whole number';
    if ((vehicleId && !driverId) || (!vehicleId && driverId)) e.assign = 'Pick both a vehicle and a driver, or neither.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!validate()) return setError('Please fix the highlighted fields.');
    setBusy(true);
    setError(null);
    const body = {
      ...Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])),
      passengerCount: Number(form.passengerCount || 0),
      scheduledStartTime: start.toISOString(),
      expectedEndTime: end.toISOString(),
    };
    try {
      if (editing) {
        await tripAdmin.update(id, body);
        Alert.alert('Trip updated', 'The changes were saved.');
        router.back();
      } else {
        const { trip } = await tripAdmin.create({ ...body, tripDate: start.toISOString(), requiresApproval, vehicle: vehicleId || undefined, driver: driverId || undefined });
        Alert.alert('Trip created', `${trip.tripNumber} · ${trip.status}`);
        router.replace(`/trip/${trip._id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: editing ? 'Edit trip' : 'New trip request' }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Screen>
          <ErrorBanner message={error} />

          <Panel title="Trip & customer" icon={FilePlus}>
            <Field label="Trip title *" icon={Type} placeholder="e.g. Airport drop – CEO" value={form.tripTitle} onChangeText={set('tripTitle')} error={errors.tripTitle} />
            <Field label="Customer / client name *" icon={User} value={form.customerName} onChangeText={set('customerName')} error={errors.customerName} />
            <Field label="Customer phone *" icon={Phone} keyboardType="phone-pad" value={form.customerPhone} onChangeText={set('customerPhone')} error={errors.customerPhone} />
          </Panel>

          <Panel title="Route & time" icon={Navigation}>
            <Field label="Pickup location *" icon={MapPin} value={form.pickupLocation} onChangeText={set('pickupLocation')} error={errors.pickupLocation} />
            <Field label="Destination *" icon={MapPin} value={form.destination} onChangeText={set('destination')} error={errors.destination} />
            <DateTimeField
              label="Scheduled start *"
              value={start}
              error={errors.start}
              onChange={(d) => {
                // keep the same duration when the start moves
                const dur = end && start ? end - start : 2 * 3600 * 1000;
                setStart(d);
                setEnd(new Date(d.getTime() + Math.max(dur, 30 * 60 * 1000)));
                setVehicleId('');
                setDriverId('');
              }}
            />
            <DateTimeField
              label="Expected arrival *"
              value={end}
              error={errors.end}
              minimumDate={start}
              onChange={(d) => {
                setEnd(d);
                setVehicleId('');
                setDriverId('');
              }}
            />
          </Panel>

          <Panel title="Details" icon={Briefcase}>
            <Field label="Purpose *" icon={Briefcase} placeholder="e.g. Client meeting" value={form.purpose} onChangeText={set('purpose')} error={errors.purpose} />
            <Field label="Passengers" icon={Users} keyboardType="number-pad" value={form.passengerCount} onChangeText={set('passengerCount')} error={errors.passengerCount} />
            <Field label="Cargo description" icon={Package} placeholder="Optional" value={form.cargoDescription} onChangeText={set('cargoDescription')} />
            <Field label="Notes for the driver" icon={StickyNote} placeholder="Optional" multiline value={form.tripNotes} onChangeText={set('tripNotes')} />
            {!editing ? (
              <Pressable
                onPress={companyApproval ? undefined : () => setRequiresApproval((v) => !v)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 4, opacity: companyApproval ? 0.7 : 1 }}
              >
                <Switch
                  value={requiresApproval}
                  onValueChange={setRequiresApproval}
                  disabled={companyApproval}
                  trackColor={{ false: colors.elevated, true: 'rgba(56,189,248,0.5)' }}
                  thumbColor={requiresApproval ? colors.accent : colors.muted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.medium }}>Needs manager approval</Text>
                  <Text variant="faint" style={{ marginTop: 2 }}>
                    {companyApproval ? 'Required for every new trip (Settings → Trips).' : 'A manager must approve this trip before it is dispatched.'}
                  </Text>
                </View>
              </Pressable>
            ) : null}
          </Panel>

          {!editing && can('trips.assign') ? (
            <Panel
              title="Assign now (optional)"
              subtitle={requiresApproval ? 'The driver is notified once a manager approves' : 'Only vehicles and drivers free for this time are listed'}
              icon={Navigation}
            >
              <AssignPicker
                startTime={start}
                endTime={end}
                vehicleId={vehicleId}
                driverId={driverId}
                onVehicle={setVehicleId}
                onDriver={setDriverId}
                optional
              />
              {errors.assign ? <Text style={{ color: '#fca5a5', fontSize: 12, marginTop: 6 }}>{errors.assign}</Text> : null}
            </Panel>
          ) : null}

          <Button title={editing ? 'Save changes' : 'Create trip'} icon={editing ? Save : FilePlus} onPress={submit} loading={busy} />
        </Screen>
      </KeyboardAvoidingView>
    </>
  );
}
