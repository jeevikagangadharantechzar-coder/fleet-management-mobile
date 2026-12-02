import { useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarClock } from 'lucide-react-native';
import { Button, Field, Text } from './ui';
import { colors, fonts } from '../theme';

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (d) => (d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` : '');
const pretty = (d) => (d ? d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

/**
 * Date + time picker field.
 *  Android: system date dialog, then time dialog.  iOS: spinner in a bottom sheet.
 *  Web: typed "YYYY-MM-DD HH:mm".
 */
export default function DateTimeField({ label, value, onChange, error, minimumDate }) {
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState(value || new Date());

  if (Platform.OS === 'web') {
    return (
      <WebField label={label} value={value} onChange={onChange} error={error} />
    );
  }

  const open = () => {
    const base = value || nextHour();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: base,
        mode: 'date',
        minimumDate,
        onChange: (e, date) => {
          if (e.type !== 'set' || !date) return;
          DateTimePickerAndroid.open({
            value: date,
            mode: 'time',
            is24Hour: false,
            onChange: (e2, time) => {
              if (e2.type !== 'set' || !time) return;
              const d = new Date(date);
              d.setHours(time.getHours(), time.getMinutes(), 0, 0);
              onChange(d);
            },
          });
        },
      });
    } else {
      setDraft(base);
      setIosOpen(true);
    }
  };

  return (
    <View style={{ marginBottom: 16 }}>
      {label ? <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginBottom: 7 }}>{label}</Text> : null}
      <Pressable
        onPress={open}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: 'rgba(11,18,32,0.8)',
          borderWidth: 1,
          borderColor: error ? 'rgba(239,68,68,0.6)' : colors.line,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 13,
        }}
      >
        <CalendarClock size={16} color={value ? colors.accent : colors.faint} />
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: value ? colors.ink : colors.faint }}>{value ? pretty(value) : 'Choose date & time'}</Text>
      </Pressable>
      {error ? <Text style={{ fontFamily: fonts.regular, color: '#fca5a5', fontSize: 12, marginTop: 5 }}>{error}</Text> : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={iosOpen} transparent animationType="slide" onRequestClose={() => setIosOpen(false)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(2,6,14,0.6)' }} onPress={() => setIosOpen(false)} />
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 32, borderTopWidth: 1, borderColor: colors.lineStrong }}>
            <DateTimePicker value={draft} mode="datetime" display="spinner" themeVariant="dark" minimumDate={minimumDate} onChange={(_, d) => d && setDraft(d)} />
            <Button
              title="Done"
              onPress={() => {
                onChange(draft);
                setIosOpen(false);
              }}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

function WebField({ label, value, onChange, error }) {
  const [text, setText] = useState(toLocalInput(value));
  const [bad, setBad] = useState(false);
  return (
    <Field
      label={label}
      icon={CalendarClock}
      placeholder="YYYY-MM-DD HH:mm"
      value={text}
      error={error || (bad ? 'Use the format YYYY-MM-DD HH:mm' : null)}
      onChangeText={(t) => {
        setText(t);
        const m = t.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/);
        setBad(!!t.trim() && !m);
        if (m) onChange(new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
      }}
    />
  );
}

export function nextHour(from = new Date()) {
  const d = new Date(from);
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + 1);
  return d;
}
