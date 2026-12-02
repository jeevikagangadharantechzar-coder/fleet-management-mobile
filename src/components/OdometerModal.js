import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Gauge, RotateCcw } from 'lucide-react-native';
import { Button, EdgeLight, Field, Text } from './ui';
import { colors, fonts } from '../theme';

/*
 * Start / complete trip: the driver types the odometer reading AND takes a photo
 * of the odometer. Both are required. On phones the photo comes from the camera
 * only (no gallery), so an old picture cannot be reused; the browser preview has
 * no camera, so it falls back to picking a file.
 */
function toFile(asset) {
  const type = asset.mimeType || 'image/jpeg';
  const sub = type.split('/')[1];
  const ext = sub === 'png' ? 'png' : sub === 'webp' ? 'webp' : 'jpg';
  return { uri: asset.uri, type, name: asset.fileName || `odometer-${Date.now()}.${ext}` };
}

export default function OdometerModal({ visible, title, message, label, confirmText = 'Confirm', confirmVariant = 'primary', onSubmit, onClose }) {
  const [value, setValue] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Clear the form whenever the dialog closes, so it opens empty next time
  const close = () => {
    setValue('');
    setPhoto(null);
    setError(null);
    onClose();
  };

  const takePhoto = async () => {
    let result;
    if (Platform.OS === 'web') {
      result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    } else {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera blocked', 'Allow camera access in your phone settings to photograph the odometer.');
        return;
      }
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    }
    if (!result.canceled && result.assets?.[0]) {
      setPhoto(toFile(result.assets[0]));
      setError(null);
    }
  };

  const submit = async () => {
    const km = value.trim();
    if (!km || Number.isNaN(Number(km)) || Number(km) < 0) return setError('Enter the odometer reading in km.');
    if (!photo) return setError('Take a photo of the odometer.');
    setBusy(true);
    setError(null);
    try {
      await onSubmit(Number(km), photo);
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : close} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(2,6,14,0.75)', justifyContent: 'center', padding: 20 }} onPress={busy ? undefined : close}>
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.lineStrong,
              overflow: 'hidden',
              maxHeight: '92%',
              elevation: 12,
            }}
          >
            <EdgeLight />
            <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
              <Text style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ink, marginBottom: 4 }}>{title}</Text>
              {message ? <Text variant="muted" style={{ marginBottom: 16 }}>{message}</Text> : <View style={{ height: 12 }} />}

              <Field label={label} icon={Gauge} keyboardType="numeric" value={value} onChangeText={setValue} placeholder="e.g. 45210" />

              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginBottom: 8 }}>Odometer photo (required)</Text>
              {photo ? (
                <View style={{ marginBottom: 12 }}>
                  <Image source={{ uri: photo.uri }} style={{ width: '100%', height: 180, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.deep }} />
                  <Button title="Retake photo" icon={RotateCcw} variant="secondary" onPress={takePhoto} style={{ marginTop: 10 }} />
                </View>
              ) : (
                <Pressable
                  onPress={takePhoto}
                  style={({ pressed }) => ({
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: colors.lineStrong,
                    borderRadius: 12,
                    paddingVertical: 26,
                    alignItems: 'center',
                    marginBottom: 12,
                    backgroundColor: 'rgba(11,18,32,0.5)',
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Camera size={26} color={colors.accent} />
                  <Text style={{ marginTop: 8 }}>{Platform.OS === 'web' ? 'Choose odometer photo' : 'Take odometer photo'}</Text>
                  <Text variant="faint" style={{ marginTop: 2 }}>The reading must be clearly visible</Text>
                </Pressable>
              )}

              {error ? <Text style={{ color: '#fca5a5', marginBottom: 12 }}>{error}</Text> : null}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Cancel" variant="secondary" onPress={close} disabled={busy} style={{ flex: 1 }} />
                <Button title={confirmText} variant={confirmVariant} onPress={submit} loading={busy} style={{ flex: 1 }} />
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
