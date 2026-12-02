import { useState } from 'react';
import { Alert, Linking, Pressable, RefreshControl, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Ban,
  Briefcase,
  Calendar,
  Car,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Clock,
  FileText,
  Flag,
  Fuel,
  Gauge,
  History,
  Hourglass,
  IdCard,
  Map,
  MapPin,
  MessageSquare,
  Package,
  Pause,
  Pencil,
  Phone,
  Play,
  Receipt,
  Route,
  Timer,
  TriangleAlert,
  User,
  UserRoundCheck,
  Users,
} from 'lucide-react-native';
import { tripAdmin, trips } from '../../src/api';
import { appMode } from '../../src/roles';
import { useAuth } from '../../src/auth/AuthContext';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import PromptModal from '../../src/components/PromptModal';
import OdometerModal from '../../src/components/OdometerModal';
import AuthImage from '../../src/components/AuthImage';
import AttachmentViewer from '../../src/components/AttachmentViewer';
import { odometerPhotoUrl } from '../../src/files';
import { Badge, Button, Chip, EmptyState, ErrorBanner, InfoRow, Loading, Panel, Text } from '../../src/components/ui';
import { colors, fonts, tripStatusMeta } from '../../src/theme';
import { formatDateTime } from '../../src/utils/format';

// Journey update types, as in the web JourneyUpdateModal.
const EVENT_TYPES = [
  { type: 'location', label: 'Location update', short: 'Location', icon: MapPin, placeholder: 'e.g. Crossed toll plaza, NH44' },
  { type: 'note', label: 'Trip note', short: 'Note', icon: MessageSquare, placeholder: 'Any update for the office' },
  { type: 'delay', label: 'Delay (notifies managers)', short: 'Delay', icon: Timer, placeholder: 'Why are you delayed?' },
  { type: 'issue', label: 'Issue / problem (notifies managers)', short: 'Issue', icon: TriangleAlert, placeholder: 'Describe the problem' },
  { type: 'fuel', label: 'Fuel stop', short: 'Fuel', icon: Fuel, placeholder: 'Litres filled', numeric: true },
];
const EVENT_META = Object.fromEntries(EVENT_TYPES.map((e) => [e.type, e]));
const EVENT_COLOR = { issue: '#fca5a5', delay: '#fcd34d', location: '#7dd3fc', fuel: '#5eead4', note: colors.muted };
const EXPENSE_OPEN = ['Accepted', 'In Progress', 'Paused', 'Completed'];

// Trip status audit trail (statusHistory.action) → label + colour, like the web "Status Audit Trail".
const HISTORY_META = {
  CREATED: { label: 'Trip created', color: colors.muted },
  APPROVED: { label: 'Approved', color: '#86efac' },
  REJECTED: { label: 'Rejected', color: '#fca5a5' },
  INITIAL_ASSIGNMENT: { label: 'Assigned', color: '#7dd3fc' },
  ASSIGNMENT: { label: 'Vehicle & driver assigned', color: '#7dd3fc' },
  REASSIGNMENT: { label: 'Reassigned', color: '#7dd3fc' },
  EDITED: { label: 'Trip details edited', color: colors.muted },
  DRIVER_ACCEPTED: { label: 'Accepted by driver', color: '#a5b4fc' },
  DRIVER_DECLINED: { label: 'Declined by driver', color: '#fca5a5' },
  STARTED: { label: 'Trip started', color: '#5eead4' },
  PAUSED: { label: 'Paused', color: '#fcd34d' },
  RESUMED: { label: 'Resumed', color: '#5eead4' },
  COMPLETED: { label: 'Completed', color: '#86efac' },
  REVIEWED: { label: 'Reviewed & closed', color: colors.muted },
  CANCELLED: { label: 'Cancelled', color: '#fca5a5' },
};
const historyMeta = (action = '') =>
  HISTORY_META[action] || { label: action.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), color: colors.muted };

export default function TripDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { can } = useAuth();
  const { data: trip, error, loading, refreshing, refresh, reload, setData } = useLoader(async () => (await trips.get(id)).trip, ['trips']);
  const [busy, setBusy] = useState(null);
  const [prompt, setPrompt] = useState(null);
  const [odo, setOdo] = useState(null); // start / complete dialog (reading + photo)
  const [viewing, setViewing] = useState(null); // index into odometerPhotos

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }
  if (!trip) {
    return (
      <Screen>
        <ErrorBanner message={error || 'Trip not found.'} onRetry={reload} />
      </Screen>
    );
  }

  const apply = (res) => (res?.trip ? setData(res.trip) : reload());
  const run = async (key, fn) => {
    setBusy(key);
    try {
      apply(await fn());
    } catch (err) {
      Alert.alert('Action failed', err.message);
    } finally {
      setBusy(null);
    }
  };
  const ask = (cfg) => setPrompt({ ...cfg, onSubmit: async (v) => apply(await cfg.action(v)) });
  const askOdometer = (cfg) => setOdo({ ...cfg, onSubmit: async (km, photo) => apply(await cfg.action(km, photo)) });

  const s = trip.status;
  const meta = tripStatusMeta(s);
  const vehicle = trip.vehicle;

  /* ---- actions available for this status (same rules as the backend) ---- */
  const primary = [];
  const secondary = [];
  if (s === 'Assigned' && can('trips.accept')) {
    primary.push(<Button key="accept" title="Accept trip" icon={CircleCheck} variant="success" loading={busy === 'accept'} onPress={() => run('accept', () => trips.accept(id))} />);
  }
  if (s === 'Assigned' && can('trips.start')) {
    // A trip must be accepted before it can be started (the backend enforces this too)
    primary.push(
      <Text key="start-hint" variant="faint" style={{ textAlign: 'center' }}>
        Accept the trip first – you can start it after accepting.
      </Text>,
    );
  }
  if (s === 'Accepted' && can('trips.start')) {
    primary.push(
      <Button
        key="start"
        title="Start trip"
        icon={Play}
        onPress={() =>
          askOdometer({
            title: 'Start trip',
            message: vehicle?.currentOdometer != null ? `${vehicle.registrationNumber}'s last reading: ${vehicle.currentOdometer} km` : 'Enter the odometer reading and photograph it before you drive.',
            label: 'Starting odometer (km)',
            confirmText: 'Start',
            action: (km, photo) => trips.start(id, km, photo),
          })
        }
      />,
    );
  }
  if (['In Progress', 'Paused'].includes(s) && can('trips.complete')) {
    primary.push(
      <Button
        key="complete"
        title="Complete trip"
        icon={Flag}
        variant="success"
        onPress={() =>
          askOdometer({
            title: 'Complete trip',
            message: trip.startingOdometer != null ? `Started at ${trip.startingOdometer} km` : 'Enter the final odometer reading and photograph it.',
            label: 'Ending odometer (km)',
            confirmText: 'Complete',
            confirmVariant: 'success',
            action: (km, photo) => trips.complete(id, km, photo),
          })
        }
      />,
    );
  }
  if (s === 'In Progress' && can('trips.pause')) {
    secondary.push(<Button key="pause" title="Pause" icon={Pause} variant="secondary" loading={busy === 'pause'} onPress={() => run('pause', () => trips.pause(id))} style={{ flex: 1 }} />);
  }
  if (s === 'Paused' && can('trips.pause')) {
    secondary.push(<Button key="resume" title="Resume" icon={Play} variant="secondary" loading={busy === 'resume'} onPress={() => run('resume', () => trips.resume(id))} style={{ flex: 1 }} />);
  }
  if (EXPENSE_OPEN.includes(s) && can('expenses.submit')) {
    secondary.push(
      <Button
        key="expense"
        title="Add expense"
        icon={Receipt}
        variant="secondary"
        onPress={() => router.push({ pathname: '/expense/new', params: { tripId: id, tripNumber: trip.tripNumber } })}
        style={{ flex: 1 }}
      />,
    );
  }
  /* ---- dispatcher / manager actions (web Trip Management row menu) ---- */
  const ops = [];
  if (s === 'Pending Approval' && can('trips.approve')) {
    ops.push(<Button key="approve" title="Approve request" icon={CircleCheck} variant="success" loading={busy === 'approve'} onPress={() => run('approve', () => tripAdmin.approve(id))} />);
  }
  if (s === 'Pending Approval' && can('trips.reject')) {
    ops.push(
      <Button
        key="rejectReq"
        title="Reject request"
        icon={CircleX}
        variant="danger"
        onPress={() =>
          ask({ title: 'Reject trip request', label: 'Reason', placeholder: 'Why is this request rejected?', confirmText: 'Reject', confirmVariant: 'danger', action: (v) => tripAdmin.rejectRequest(id, v) })
        }
      />,
    );
  }
  if (['Requested', 'Assigned', 'Accepted'].includes(s) && can('trips.assign')) {
    const isChange = !!(trip.vehicle || trip.driver);
    ops.push(
      <Button
        key="assign"
        title={isChange ? 'Reassign vehicle / driver' : 'Assign vehicle & driver'}
        icon={UserRoundCheck}
        variant={isChange ? 'secondary' : 'primary'}
        onPress={() => router.push({ pathname: '/trip/assign', params: { id } })}
      />,
    );
  }
  if (s === 'Completed' && can('trips.approve')) {
    ops.push(
      <Button
        key="review"
        title="Review & close"
        icon={ClipboardCheck}
        onPress={() =>
          ask({ title: 'Review & close trip', message: 'Add review notes (kept in the trip history).', label: 'Review notes', placeholder: 'e.g. Distance and expenses checked', confirmText: 'Close trip', action: (v) => tripAdmin.review(id, v) })
        }
      />,
    );
  }
  const opsSecondary = [];
  if (!['Completed', 'Cancelled', 'Rejected', 'Closed'].includes(s) && can('trips.edit')) {
    opsSecondary.push(<Button key="edit" title="Edit" icon={Pencil} variant="secondary" onPress={() => router.push({ pathname: '/trip/form', params: { id } })} style={{ flex: 1 }} />);
  }
  if (!['Completed', 'Cancelled', 'Rejected', 'Closed'].includes(s) && can('trips.cancel')) {
    opsSecondary.push(
      <Button
        key="cancel"
        title="Cancel trip"
        icon={Ban}
        variant="danger"
        onPress={() =>
          ask({
            title: 'Cancel trip',
            message: trip.driver ? 'The assigned driver will be notified.' : undefined,
            label: 'Reason',
            placeholder: 'Why is this trip cancelled?',
            confirmText: 'Cancel trip',
            confirmVariant: 'danger',
            action: (v) => tripAdmin.cancel(id, v),
          })
        }
        style={{ flex: 1 }}
      />,
    );
  }

  if (['Assigned', 'Accepted'].includes(s) && can('trips.accept')) {
    secondary.push(
      <Button
        key="reject"
        title="Decline"
        icon={CircleX}
        variant="danger"
        onPress={() =>
          ask({
            title: 'Decline trip',
            message: 'The dispatcher will be told and can assign another driver.',
            label: 'Reason',
            placeholder: 'Why can you not take this trip?',
            confirmText: 'Decline',
            confirmVariant: 'danger',
            action: (v) => trips.reject(id, v),
          })
        }
        style={{ flex: 1 }}
      />,
    );
  }

  const canAddEvent = ['In Progress', 'Paused'].includes(s) && can('trips.start');
  const odometerPhotos = [
    trip.startOdometerPhoto && { key: `${trip._id}-odo-start`, which: 'start', label: 'Start', name: 'Start odometer', mimeType: trip.startOdometerPhoto.mimeType },
    trip.endOdometerPhoto && { key: `${trip._id}-odo-end`, which: 'end', label: 'End', name: 'End odometer', mimeType: trip.endOdometerPhoto.mimeType },
  ]
    .filter(Boolean)
    .map((f) => ({ ...f, uri: odometerPhotoUrl(trip._id, f.which) }));
  const events = [...(trip.events || [])].sort((a, b) => new Date(b.at) - new Date(a.at));
  const openMaps = () =>
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(trip.pickupLocation)}&destination=${encodeURIComponent(trip.destination)}`,
    );

  return (
    <>
      <Stack.Screen options={{ title: trip.tripNumber || 'Trip' }} />
      <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
        <ErrorBanner message={error} onRetry={reload} />

        {/* Hero: title, status, route */}
        <Panel>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2, color: colors.accent, textTransform: 'uppercase', marginBottom: 4 }}>
                {trip.tripNumber}
              </Text>
              <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink }}>{trip.tripTitle}</Text>
            </View>
            <Badge label={meta.label} color={meta.badge} />
          </View>

          <View style={{ marginTop: 16, flexDirection: 'row' }}>
            <View style={{ alignItems: 'center', marginRight: 12, paddingTop: 4 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: colors.success }} />
              <View style={{ width: 1, flex: 1, backgroundColor: colors.lineStrong, marginVertical: 4 }} />
              <MapPin size={14} color={colors.danger} />
            </View>
            <View style={{ flex: 1, gap: 14 }}>
              <View>
                <Text variant="label">Pickup</Text>
                <Text style={{ marginTop: 2 }}>{trip.pickupLocation}</Text>
              </View>
              <View>
                <Text variant="label">Destination</Text>
                <Text style={{ marginTop: 2 }}>{trip.destination}</Text>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <Chip label="Open in Maps" icon={Map} onPress={openMaps} />
            {trip.customerPhone ? <Chip label="Call customer" icon={Phone} onPress={() => Linking.openURL(`tel:${trip.customerPhone}`)} /> : null}
          </View>
        </Panel>

        {/* Actions */}
        {primary.length || secondary.length ? (
          <View style={{ gap: 10, marginBottom: 16 }}>
            {primary}
            {secondary.length ? <View style={{ flexDirection: 'row', gap: 10 }}>{secondary}</View> : null}
          </View>
        ) : null}
        {ops.length || opsSecondary.length ? (
          <View style={{ gap: 10, marginBottom: 16 }}>
            {ops}
            {opsSecondary.length ? <View style={{ flexDirection: 'row', gap: 10 }}>{opsSecondary}</View> : null}
          </View>
        ) : null}
        {s === 'Cancelled' && trip.cancellationReason ? (
          <Panel title="Cancelled" icon={Ban} iconColor="#fca5a5" style={{ borderColor: 'rgba(239,68,68,0.35)' }}>
            <Text>{trip.cancellationReason}</Text>
          </Panel>
        ) : null}
        {s === 'Rejected' && trip.rejectionReason ? (
          <Panel title="Rejected" icon={CircleX} iconColor="#fca5a5" style={{ borderColor: 'rgba(239,68,68,0.35)' }}>
            <Text>{trip.rejectionReason}</Text>
          </Panel>
        ) : null}

        {/* Driver (for dispatchers / managers) */}
        {appMode(can) === 'dispatch' ? (
          <Panel title="Driver" icon={IdCard} bodyStyle={{ paddingHorizontal: 16 }}>
            {trip.driver ? (
              <>
                <InfoRow
                  icon={User}
                  label="Name"
                  value={trip.driver.fullName}
                  onPress={can('drivers.view') ? () => router.push(`/driver/${trip.driver._id}`) : undefined}
                />
                <InfoRow icon={Phone} label="Phone" value={trip.driver.phone || trip.driver.user?.phone} onPress={trip.driver.phone ? () => Linking.openURL(`tel:${trip.driver.phone}`) : undefined} last />
              </>
            ) : (
              <InfoRow icon={User} label="Name" value="Not assigned yet" last />
            )}
          </Panel>
        ) : null}

        <Panel title="Trip details" icon={FileText} bodyStyle={{ paddingHorizontal: 16 }}>
          <InfoRow icon={User} label="Customer" value={trip.customerName} />
          <InfoRow icon={Phone} label="Phone" value={trip.customerPhone} onPress={trip.customerPhone ? () => Linking.openURL(`tel:${trip.customerPhone}`) : undefined} />
          <InfoRow icon={Briefcase} label="Purpose" value={trip.purpose} />
          <InfoRow icon={Users} label="Passengers" value={trip.passengerCount} />
          <InfoRow icon={Calendar} label="Scheduled" value={formatDateTime(trip.scheduledStartTime)} />
          <InfoRow icon={Hourglass} label="Expected end" value={formatDateTime(trip.expectedEndTime)} />
          {trip.actualStartTime ? <InfoRow icon={Play} label="Started" value={formatDateTime(trip.actualStartTime)} /> : null}
          {trip.actualEndTime ? <InfoRow icon={Flag} label="Finished" value={formatDateTime(trip.actualEndTime)} /> : null}
          {trip.cargoDescription ? <InfoRow icon={Package} label="Cargo" value={trip.cargoDescription} /> : null}
          {/* Trip notes are stored as `tripNotes` */}
          <InfoRow icon={FileText} label="Notes" value={trip.tripNotes || trip.notes} last />
        </Panel>

        <Panel title="Vehicle & odometer" icon={Car} bodyStyle={{ paddingHorizontal: 16 }}>
          <InfoRow
            icon={Car}
            label="Vehicle"
            value={vehicle ? `${vehicle.registrationNumber}${vehicle.name ? ` · ${vehicle.name}` : ''}` : 'Not assigned yet'}
            onPress={vehicle && can('vehicles.view') ? () => router.push(`/vehicle/${vehicle._id}`) : undefined}
            last={trip.startingOdometer == null}
          />
          {trip.startingOdometer != null ? <InfoRow icon={Gauge} label="Start" value={`${trip.startingOdometer} km`} last={trip.endingOdometer == null} /> : null}
          {trip.endingOdometer != null ? <InfoRow icon={Gauge} label="End" value={`${trip.endingOdometer} km`} /> : null}
          {trip.endingOdometer != null ? <InfoRow icon={Route} label="Distance" value={`${trip.totalDistance || 0} km`} last /> : null}
          {odometerPhotos.length ? (
            <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 14 }}>
              {odometerPhotos.map((f, i) => (
                <Pressable key={f.key} onPress={() => setViewing(i)} style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.7 : 1 })}>
                  <Text variant="label" style={{ marginBottom: 6 }}>{f.label} odometer photo</Text>
                  <AuthImage uri={f.uri} cacheKey={f.key} mimeType={f.mimeType} style={{ width: '100%', height: 110, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong }} />
                </Pressable>
              ))}
            </View>
          ) : null}
        </Panel>

        <Panel title="Journey updates" subtitle={canAddEvent ? 'Keep the office informed while you drive' : undefined} icon={Route} bodyStyle={null}>
          {canAddEvent ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16, borderBottomWidth: events.length ? 1 : 0, borderBottomColor: colors.line }}>
              {EVENT_TYPES.map((e) => (
                <Chip
                  key={e.type}
                  label={e.short}
                  icon={e.icon}
                  onPress={() =>
                    ask({
                      title: e.label,
                      label: e.numeric ? 'Litres' : e.short,
                      placeholder: e.placeholder,
                      icon: e.icon,
                      keyboardType: e.numeric ? 'decimal-pad' : undefined,
                      confirmText: 'Send update',
                      action: (v) =>
                        trips.addEvent(
                          id,
                          e.type === 'fuel'
                            ? { eventType: 'fuel', fuelLitres: Number(v), message: `Fuel stop: ${v} L` }
                            : { eventType: e.type, [e.type === 'location' ? 'location' : 'message']: v },
                        ),
                    })
                  }
                />
              ))}
            </View>
          ) : null}
          {events.length ? (
            events.map((ev, i) => {
              const em = EVENT_META[ev.eventType] || EVENT_META.note;
              const Icon = em.icon;
              const c = EVENT_COLOR[ev.eventType] || colors.muted;
              return (
                <View key={ev._id || i} style={[{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12 }, i < events.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line }]}>
                  <View style={{ width: 30, height: 30, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: 'rgba(11,18,32,0.7)', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <Icon size={15} color={c} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="medium" style={{ color: c, fontSize: 13 }}>
                      {em.short}
                    </Text>
                    {ev.location ? <Text style={{ marginTop: 2 }}>{ev.location}</Text> : null}
                    {ev.message ? <Text style={{ marginTop: 2 }}>{ev.message}</Text> : null}
                    {ev.geo ? (
                      <Text
                        variant="faint"
                        style={{ marginTop: 2, color: '#7dd3fc' }}
                        onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${ev.geo.lat},${ev.geo.lng}`)}
                      >
                        {'\u{1F4CD}'} {ev.geo.place || 'Phone location'}
                      </Text>
                    ) : null}
                    <Text variant="faint" style={{ marginTop: 4 }}>
                      {formatDateTime(ev.at)}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <EmptyState icon={Clock} title="No journey updates" text={canAddEvent ? 'Send your first update with the buttons above.' : 'Updates are sent while the trip is in progress.'} />
          )}
        </Panel>

        {/* Status audit trail, oldest first */}
        <Panel title="Trip history" subtitle="Every status change, who made it and when" icon={History} bodyStyle={{ paddingHorizontal: 16, paddingVertical: 8 }}>
          {trip.statusHistory?.length || trip.assignmentHistory?.length ? (
            [...(trip.statusHistory || []), ...(trip.assignmentHistory || [])]
              .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
              .map((h, i, list) => {
                const hm = historyMeta(h.action);
                const last = i === list.length - 1;
                return (
                  <View key={h._id || i} style={{ flexDirection: 'row' }}>
                    {/* Timeline rail */}
                    <View style={{ width: 22, alignItems: 'center' }}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 14, backgroundColor: hm.color, borderWidth: 2, borderColor: colors.surface }} />
                      {!last ? <View style={{ width: 1, flex: 1, backgroundColor: colors.lineStrong }} /> : null}
                    </View>
                    <View style={{ flex: 1, paddingVertical: 10, paddingLeft: 8 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                        <Text variant="medium" style={{ color: hm.color, flex: 1 }}>
                          {hm.label}
                        </Text>
                        <Text variant="faint">{formatDateTime(h.timestamp)}</Text>
                      </View>
                      {h.details ? (
                        <Text variant="muted" style={{ marginTop: 2, lineHeight: 18 }}>
                          {h.details}
                        </Text>
                      ) : null}
                      {h.reason ? (
                        <Text variant="faint" style={{ marginTop: 2, color: '#fcd34d', fontStyle: 'italic' }}>
                          Reason: {h.reason}
                        </Text>
                      ) : null}
                      <Text variant="faint" style={{ marginTop: 3 }}>
                        by {h.performedBy?.name || 'System'}
                      </Text>
                    </View>
                  </View>
                );
              })
          ) : (
            <EmptyState icon={History} title="No history yet" />
          )}
          {trip.reviewNotes ? (
            <View style={{ marginTop: 6, marginBottom: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: 'rgba(11,18,32,0.6)' }}>
              <Text variant="label">Manager review</Text>
              <Text style={{ marginTop: 4 }}>{trip.reviewNotes}</Text>
            </View>
          ) : null}
        </Panel>
      </Screen>

      <PromptModal visible={!!prompt} {...(prompt || {})} onClose={() => setPrompt(null)} />
      <OdometerModal visible={!!odo} {...(odo || {})} onClose={() => setOdo(null)} />
      <AttachmentViewer files={odometerPhotos} index={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
