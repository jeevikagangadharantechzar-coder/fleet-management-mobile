import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, View } from 'react-native';
import { ImageOff, RotateCw } from 'lucide-react-native';
import { cachedServerFile, fetchBlobUrl } from '../files';
import { colors } from '../theme';
import { Text } from './ui';

/**
 * Shows an image stored on the backend (needs the login token).
 *  - Phone: downloads it once into the app cache and shows the local copy.
 *  - Browser: fetches it with the token and shows a temporary blob: URL.
 *  - `local`: a photo already on the device (just taken / picked) — shown directly.
 * cacheKey: a stable id for the file (the attachment id).
 */
export default function AuthImage({ uri, cacheKey, mimeType, local = false, style, resizeMode = 'cover', compact = true }) {
  const [src, setSrc] = useState(local ? uri : null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (local) {
      setSrc(uri);
      return undefined;
    }
    let alive = true;
    let blobUrl;
    setError(null);
    setSrc(null);
    setLoaded(false);
    const job = Platform.OS === 'web' ? fetchBlobUrl(uri) : cachedServerFile(uri, cacheKey || uri, mimeType);
    job
      .then((u) => {
        if (Platform.OS === 'web') blobUrl = u;
        if (alive) setSrc(u);
      })
      .catch((err) => alive && setError(err));
    return () => {
      alive = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [uri, cacheKey, mimeType, local, attempt]);

  if (error) {
    const missing = error.status === 404;
    return (
      <Pressable
        onPress={missing ? undefined : () => setAttempt((n) => n + 1)}
        style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.deep, padding: 6 }]}
      >
        {missing ? <ImageOff size={compact ? 20 : 36} color="#fca5a5" /> : <RotateCw size={compact ? 18 : 30} color={colors.muted} />}
        <Text variant="faint" style={{ textAlign: 'center', marginTop: 4, fontSize: compact ? 10 : 13, color: missing ? '#fca5a5' : colors.muted }} numberOfLines={3}>
          {missing ? 'Missing on server' : compact ? 'Tap to retry' : `${error.message} Tap to retry.`}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={[style, { overflow: 'hidden', backgroundColor: compact ? colors.deep : 'transparent' }]}>
      {src ? (
        <Image
          source={{ uri: src }}
          style={{ width: '100%', height: '100%' }}
          resizeMode={resizeMode}
          // Downscale big photos/screenshots so Android can draw them.
          resizeMethod={compact ? 'resize' : 'auto'}
          onLoad={() => setLoaded(true)}
          onError={(e) => setError({ status: 0, message: e?.nativeEvent?.error || 'This image could not be displayed.' })}
        />
      ) : null}
      {!loaded ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : null}
    </View>
  );
}
