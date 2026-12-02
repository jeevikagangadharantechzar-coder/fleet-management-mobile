import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { Button, EdgeLight, Field, Text } from './ui';
import { colors, fonts } from '../theme';

/** Dialog asking for one value (reason, odometer, note...). Styled like the web MotionModal. */
export default function PromptModal({
  visible,
  title,
  message,
  label,
  placeholder,
  keyboardType,
  icon,
  confirmText = 'Confirm',
  confirmVariant = 'primary',
  onSubmit,
  onClose,
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (visible) {
      setValue('');
      setError(null);
    }
  }, [visible]);

  const submit = async () => {
    if (!value.trim()) return setError('This field is required.');
    setBusy(true);
    setError(null);
    try {
      await onSubmit(value.trim());
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(2,6,14,0.75)', justifyContent: 'center', padding: 20 }} onPress={busy ? undefined : onClose}>
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.lineStrong,
              padding: 20,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOpacity: 0.9,
              shadowRadius: 40,
              elevation: 12,
            }}
          >
            <EdgeLight />
            <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink, marginBottom: 4 }}>{title}</Text>
            {message ? <Text variant="muted" style={{ marginBottom: 16 }}>{message}</Text> : <View style={{ height: 12 }} />}
            <Field
              label={label}
              placeholder={placeholder}
              keyboardType={keyboardType}
              icon={icon}
              value={value}
              onChangeText={setValue}
              error={error}
              autoFocus
              multiline={!keyboardType}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="Cancel" variant="secondary" onPress={onClose} disabled={busy} style={{ flex: 1 }} />
              <Button title={confirmText} variant={confirmVariant} onPress={submit} loading={busy} style={{ flex: 1 }} />
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
