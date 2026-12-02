import { useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import AttachmentViewer from './AttachmentViewer';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Images, X } from 'lucide-react-native';
import { Button, Text } from './ui';
import { colors, fonts } from '../theme';

const MAX = 5;

// ImagePicker asset → the { uri, name, type } object React Native FormData needs.
function toFile(asset, i) {
  const type = asset.mimeType || 'image/jpeg';
  const sub = type.split('/')[1];
  const ext = sub === 'png' ? 'png' : sub === 'webp' ? 'webp' : 'jpg';
  return { uri: asset.uri, type, name: asset.fileName || `receipt-${Date.now()}-${i}.${ext}` };
}

/** Take receipt photos with the camera or pick them from the gallery. */
export default function ReceiptPicker({ photos, onChange, label = 'Receipts' }) {
  const [viewing, setViewing] = useState(null);
  const add = async (source) => {
    if (photos.length >= MAX) return Alert.alert('Limit reached', `You can attach up to ${MAX} photos at a time.`);
    let result;
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return Alert.alert('Camera blocked', 'Allow camera access in your phone settings to photograph receipts.');
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.6,
        allowsMultipleSelection: true,
        selectionLimit: MAX - photos.length,
      });
    }
    if (result.canceled) return;
    onChange([...photos, ...result.assets.map(toFile)].slice(0, MAX));
  };

  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginBottom: 8 }}>{label}</Text>
      {photos.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          {photos.map((p, i) => (
            <View key={p.uri}>
              <Pressable onPress={() => setViewing(i)}>
                <Image source={{ uri: p.uri }} style={{ width: 84, height: 84, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.deep }} />
              </Pressable>
              <Pressable
                onPress={() => onChange(photos.filter((_, j) => j !== i))}
                hitSlop={8}
                style={{ position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={13} color="#fff" strokeWidth={3} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <View
          style={{
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.lineStrong,
            borderRadius: 12,
            paddingVertical: 18,
            alignItems: 'center',
            marginBottom: 12,
            backgroundColor: 'rgba(11,18,32,0.5)',
          }}
        >
          <Text variant="faint">Photos or a scan of the bill (optional)</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Camera" icon={Camera} variant="secondary" onPress={() => add('camera')} style={{ flex: 1 }} />
        <Button title="Gallery" icon={Images} variant="secondary" onPress={() => add('library')} style={{ flex: 1 }} />
      </View>

      <AttachmentViewer
        files={photos.map((p) => ({ key: p.uri, uri: p.uri, name: p.name, mimeType: p.type, local: true }))}
        index={viewing}
        onClose={() => setViewing(null)}
      />
    </View>
  );
}
