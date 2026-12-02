import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Route, UserRoundCheck } from 'lucide-react-native';
import { tripAdmin, trips } from '../../src/api';
import Screen from '../../src/components/Screen';
import AssignPicker from '../../src/components/AssignPicker';
import { Button, ErrorBanner, Loading, Panel, Text } from '../../src/components/ui';
import { colors } from '../../src/theme';
import { formatDateTime } from '../../src/utils/format';

// Assign / reassign a vehicle and driver (web TripAssignModal).
export default function AssignTrip() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [trip, setTrip] = useState(null);
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    trips
      .get(id)
      .then(({ trip: t }) => {
        setTrip(t);
        setVehicleId(t.vehicle?._id || t.vehicle || '');
        setDriverId(t.driver?._id || t.driver || '');
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (!trip) {
    return <Screen scroll={!!error}>{error ? <ErrorBanner message={error} /> : <Loading />}</Screen>;
  }

  const isChange = !!(trip.vehicle || trip.driver);
  // Same time window fallback as the web dialog
  const start = trip.scheduledStartTime || trip.tripDate || new Date().toISOString();
  const end = trip.expectedEndTime || new Date(new Date(start).getTime() + 4 * 3600 * 1000).toISOString();

  const submit = async () => {
    if (!vehicleId || !driverId) return setError('Please select both a vehicle and a driver.');
    setBusy(true);
    setError(null);
    try {
      await tripAdmin.assign(id, vehicleId, driverId, isChange);
      Alert.alert(isChange ? 'Reassigned' : 'Assigned', 'The driver has been notified.');
      router.back();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: isChange ? 'Reassign trip' : 'Assign trip' }} />
      <Screen>
        <Panel title={`${trip.tripNumber} · ${trip.tripTitle}`} subtitle={`${formatDateTime(start)} – ${formatDateTime(end)}`} icon={Route}>
          <Text variant="muted">
            {trip.pickupLocation} {'→'} {trip.destination}
          </Text>
          {isChange ? (
            <Text variant="faint" style={{ marginTop: 8 }}>
              Currently: {trip.vehicle?.registrationNumber || 'no vehicle'} · {trip.driver?.fullName || 'no driver'}
            </Text>
          ) : null}
        </Panel>

        <ErrorBanner message={error} />

        <Panel title="Choose vehicle & driver" subtitle="Free for this trip's time window" icon={UserRoundCheck}>
          <AssignPicker
            startTime={start}
            endTime={end}
            excludeTripId={trip._id}
            vehicleId={vehicleId}
            driverId={driverId}
            onVehicle={setVehicleId}
            onDriver={setDriverId}
          />
        </Panel>

        <View style={{ gap: 10 }}>
          <Button title={isChange ? 'Save reassignment' : 'Assign trip'} icon={UserRoundCheck} onPress={submit} loading={busy} disabled={!vehicleId || !driverId} />
          <Text variant="faint" style={{ textAlign: 'center', color: colors.faint }}>
            The driver gets a notification and must accept the trip.
          </Text>
        </View>
      </Screen>
    </>
  );
}
