import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, X } from 'lucide-react-native';
import AuthImage from './AuthImage';
import { Button, Text } from './ui';
import { colors } from '../theme';
import { isImage, openServerFile } from '../files';

/**
 * Full-screen viewer for uploaded files.
 * files: [{ key, uri, name, mimeType, local? }]  — swipe between them.
 * Images are shown full screen; PDFs and other files open in the phone's own viewer.
 */
export default function AttachmentViewer({ files, index, onClose }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const [current, setCurrent] = useState(index ?? 0);
  const [opening, setOpening] = useState(false);
  const visible = index !== null && index !== undefined;

  useEffect(() => {
    if (visible) setCurrent(index);
  }, [visible, index]);

  if (!visible || !files?.length) return null;
  const file = files[current] || files[0];

  const go = (to) => {
    const i = Math.max(0, Math.min(files.length - 1, to));
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setCurrent(i);
  };

  const open = async (f) => {
    if (f.local) return;
    setOpening(true);
    try {
      await openServerFile(f.uri, { name: f.name, mimeType: f.mimeType });
    } catch (err) {
      Alert.alert('Could not open file', err.message);
    } finally {
      setOpening(false);
    }
  };

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#03060c' }}>
        <FlatList
          ref={listRef}
          data={files}
          horizontal
          pagingEnabled
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(f) => f.key}
          onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
              {isImage(item.mimeType) ? (
                <AuthImage
                  uri={item.uri}
                  cacheKey={item.key}
                  mimeType={item.mimeType}
                  local={item.local}
                  compact={false}
                  resizeMode="contain"
                  style={{ width, height: height - insets.top - insets.bottom - 140 }}
                />
              ) : (
                <View style={{ alignItems: 'center', padding: 32 }}>
                  <View style={{ width: 72, height: 72, borderRadius: 20, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                    <FileText size={32} color={colors.accent} />
                  </View>
                  <Text variant="medium" style={{ marginTop: 14, textAlign: 'center' }}>
                    {item.name}
                  </Text>
                  <Text variant="muted" style={{ marginTop: 4, marginBottom: 20 }}>
                    {item.mimeType === 'application/pdf' ? 'PDF document' : item.mimeType}
                  </Text>
                  <Button title="Open file" icon={ExternalLink} onPress={() => open(item)} loading={opening} />
                </View>
              )}
            </View>
          )}
        />

        {/* Top bar: name, counter, close */}
        <View style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text variant="medium" numberOfLines={1}>
              {file.name}
            </Text>
            <Text variant="faint">
              {current + 1} of {files.length}
            </Text>
          </View>
          {!file.local && isImage(file.mimeType) ? (
            <RoundButton onPress={() => open(file)} label="Open">
              <ExternalLink size={18} color={colors.ink} />
            </RoundButton>
          ) : null}
          <RoundButton onPress={onClose} label="Close">
            <X size={20} color={colors.ink} />
          </RoundButton>
        </View>

        {/* Previous / next */}
        {files.length > 1 ? (
          <View style={{ position: 'absolute', bottom: insets.bottom + 24, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
            <RoundButton onPress={() => go(current - 1)} disabled={current === 0} label="Previous">
              <ChevronLeft size={20} color={colors.ink} />
            </RoundButton>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {files.map((f, i) => (
                <View key={f.key} style={{ width: i === current ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === current ? colors.accent : colors.lineStrong }} />
              ))}
            </View>
            <RoundButton onPress={() => go(current + 1)} disabled={current === files.length - 1} label="Next">
              <ChevronRight size={20} color={colors.ink} />
            </RoundButton>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function RoundButton({ children, onPress, disabled, label }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.elevated : 'rgba(16,27,45,0.85)',
        borderWidth: 1,
        borderColor: colors.lineStrong,
        opacity: disabled ? 0.35 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}

