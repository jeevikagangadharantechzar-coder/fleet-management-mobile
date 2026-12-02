import { useState } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Banknote, Calendar, Car, CloudUpload, Expand, FileText, Fuel, History, Paperclip, Route, TriangleAlert, Undo2 } from 'lucide-react-native';
import { expenses } from '../../src/api';
import { expenseFileUrl, isImage } from '../../src/files';
import { useLoader } from '../../src/hooks';
import Screen from '../../src/components/Screen';
import ReceiptPicker from '../../src/components/ReceiptPicker';
import AuthImage from '../../src/components/AuthImage';
import AttachmentViewer from '../../src/components/AttachmentViewer';
import { Badge, Button, EmptyState, ErrorBanner, InfoRow, Loading, Panel, Text } from '../../src/components/ui';
import { colors, expenseStatusMeta, fonts } from '../../src/theme';
import { formatDate, formatDateTime, formatMoney, humanize } from '../../src/utils/format';

export default function ExpenseDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { data: e, error, loading, refreshing, refresh, reload } = useLoader(async () => (await expenses.get(id)).data, ['expenses']);
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(null); // index of the receipt open in the viewer

  if (loading) {
    return (
      <Screen scroll={false}>
        <Loading />
      </Screen>
    );
  }
  if (!e) {
    return (
      <Screen>
        <ErrorBanner message={error || 'Expense not found.'} onRetry={reload} />
      </Screen>
    );
  }

  const meta = expenseStatusMeta(e.status);
  const editable = ['Pending', 'Returned'].includes(e.status);
  const files = (e.attachments || []).map((a) => ({
    key: a._id,
    uri: expenseFileUrl(e._id, a._id),
    name: a.originalName || 'Receipt',
    mimeType: a.mimeType,
  }));

  const resubmit = async () => {
    setBusy(true);
    try {
      await expenses.resubmit(id, {}, photos);
      setPhotos([]);
      Alert.alert(e.status === 'Returned' ? 'Resubmitted' : 'Receipts added', 'Your expense was sent for review.');
      reload();
    } catch (err) {
      Alert.alert('Could not submit', err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: e.expenseNumber }} />
      <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}>
        <ErrorBanner message={error} onRetry={reload} />

        <Panel>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View>
              <Text variant="label">{e.category}</Text>
              <Text style={{ fontFamily: fonts.display, fontSize: 30, color: colors.ink, marginTop: 4 }}>{formatMoney(e.amount, e.currency)}</Text>
            </View>
            <Badge label={meta.label} color={meta.badge} />
          </View>
          {e.isHighValue ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
              <TriangleAlert size={13} color="#fcd34d" />
              <Text variant="faint" style={{ color: '#fcd34d' }}>High-value expense</Text>
            </View>
          ) : null}
        </Panel>

        {e.status === 'Returned' ? (
          <Panel title="Returned for correction" icon={Undo2} iconColor="#c4b5fd" style={{ borderColor: 'rgba(167,139,250,0.35)' }}>
            {e.reviewComment ? <Text>{e.reviewComment}</Text> : null}
            <Text variant="muted" style={{ marginTop: 6 }}>Add the missing receipts below and resubmit.</Text>
          </Panel>
        ) : null}
        {e.status === 'Rejected' && e.reviewComment ? (
          <Panel title="Rejected" icon={TriangleAlert} iconColor="#fca5a5" style={{ borderColor: 'rgba(239,68,68,0.35)' }}>
            <Text>{e.reviewComment}</Text>
          </Panel>
        ) : null}

        <Panel title="Details" icon={FileText} bodyStyle={{ paddingHorizontal: 16 }}>
          <InfoRow icon={Calendar} label="Date" value={formatDate(e.expenseDate)} />
          <InfoRow icon={Route} label="Trip" value={e.trip ? `${e.trip.tripNumber} · ${e.trip.tripTitle || ''}` : null} onPress={e.trip ? () => router.push(`/trip/${e.trip._id}`) : undefined} />
          <InfoRow icon={Car} label="Vehicle" value={e.vehicle?.registrationNumber} />
          {e.fuelLitres ? <InfoRow icon={Fuel} label="Fuel" value={`${e.fuelLitres} L`} /> : null}
          <InfoRow icon={FileText} label="Description" value={e.description} last={!e.payment?.paidAt} />
          {e.payment?.paidAt ? (
            <InfoRow icon={Banknote} label="Paid" value={`${formatDate(e.payment.paidAt)}${e.payment.method ? ` · ${e.payment.method}` : ''}`} last />
          ) : null}
        </Panel>

        <Panel title="Receipts" subtitle={files.length ? `${files.length} file(s) · tap to view` : 'No files'} icon={Paperclip}>
          {files.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {files.map((f, i) => (
                <Pressable key={f.key} onPress={() => setViewing(i)} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
                  {isImage(f.mimeType) ? (
                    <AuthImage uri={f.uri} cacheKey={f.key} mimeType={f.mimeType} style={{ width: 96, height: 96, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong }} />
                  ) : (
                    <View
                      style={{ width: 96, height: 96, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.deep, alignItems: 'center', justifyContent: 'center', padding: 8 }}
                    >
                      <FileText size={22} color={colors.accent} />
                      <Text variant="faint" numberOfLines={2} style={{ textAlign: 'center', marginTop: 4 }}>
                        {f.name}
                      </Text>
                    </View>
                  )}
                  <View style={{ position: 'absolute', right: 6, bottom: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(7,11,20,0.75)', alignItems: 'center', justifyContent: 'center' }}>
                    <Expand size={12} color={colors.ink} />
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <EmptyState icon={Paperclip} title="No receipts attached" style={{ paddingVertical: 12 }} />
          )}

          {editable ? (
            <View style={{ marginTop: 18 }}>
              <ReceiptPicker photos={photos} onChange={setPhotos} label="Add receipts" />
              {e.status === 'Returned' || photos.length ? (
                <Button title={e.status === 'Returned' ? 'Resubmit for review' : 'Upload receipts'} icon={CloudUpload} onPress={resubmit} loading={busy} />
              ) : null}
            </View>
          ) : null}
        </Panel>

        {e.history?.length ? (
          <Panel title="History" icon={History} bodyStyle={null}>
            {e.history.map((h, i) => (
              <View key={i} style={[{ paddingHorizontal: 16, paddingVertical: 12 }, i < e.history.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line }]}>
                <Text variant="medium">
                  {humanize(h.action)}
                  {h.by?.name ? <Text variant="muted"> by {h.by.name}</Text> : null}
                </Text>
                {h.comment ? <Text variant="muted" style={{ marginTop: 2 }}>{h.comment}</Text> : null}
                <Text variant="faint" style={{ marginTop: 3 }}>{formatDateTime(h.at)}</Text>
              </View>
            ))}
          </Panel>
        ) : null}
      </Screen>

      <AttachmentViewer files={files} index={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
