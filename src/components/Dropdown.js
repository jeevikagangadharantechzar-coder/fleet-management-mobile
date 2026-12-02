import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, X } from 'lucide-react-native';
import { EdgeLight, Text } from './ui';
import { colors, fonts } from '../theme';

/**
 * Dropdown select (the mobile version of the web <select>): a field that opens a
 * bottom sheet with the options.
 * options: [{ value, label, sublabel? }]. An option with value '' clears the choice.
 */
export default function Dropdown({ label, icon: Icon, value, options, onChange, placeholder = 'Select…', hint, disabled, emptyText = 'Nothing to choose from.' }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.value === value && o.value !== '');

  return (
    <View style={{ marginBottom: 16 }}>
      {label ? <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginBottom: 7 }}>{label}</Text> : null}
      <Pressable
        onPress={() => !disabled && setOpen(true)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: pressed ? colors.deep : 'rgba(11,18,32,0.8)',
          borderWidth: 1,
          borderColor: open ? 'rgba(56,189,248,0.6)' : colors.line,
          borderRadius: 12,
          paddingHorizontal: 14,
          paddingVertical: 12,
          opacity: disabled ? 0.5 : 1,
        })}
      >
        {Icon ? <Icon size={16} color={selected ? colors.accent : colors.faint} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 14, color: selected ? colors.ink : colors.faint }}>
            {selected ? selected.label : placeholder}
          </Text>
          {selected?.sublabel ? (
            <Text variant="faint" numberOfLines={1} style={{ marginTop: 2 }}>
              {selected.sublabel}
            </Text>
          ) : null}
        </View>
        <ChevronDown size={18} color={colors.muted} />
      </Pressable>
      {hint ? <Text variant="faint" style={{ marginTop: 5 }}>{hint}</Text> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(2,6,14,0.65)' }} onPress={() => setOpen(false)} />
        <View
          style={{
            maxHeight: '70%',
            backgroundColor: colors.surface,
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
            borderTopWidth: 1,
            borderColor: colors.lineStrong,
            paddingBottom: insets.bottom + 8,
            overflow: 'hidden',
          }}
        >
          <EdgeLight />
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 17, color: colors.ink, flex: 1 }}>{label || placeholder}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10}>
              <X size={20} color={colors.muted} />
            </Pressable>
          </View>
          <FlatList
            data={options}
            keyExtractor={(o) => String(o.value) || '__none'}
            ListEmptyComponent={<Text variant="muted" style={{ padding: 16 }}>{emptyText}</Text>}
            renderItem={({ item, index }) => {
              const active = item.value === value;
              return (
                <Pressable
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [
                    { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
                    index < options.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line },
                    active && { backgroundColor: 'rgba(56,189,248,0.1)' },
                    pressed && { backgroundColor: colors.elevated },
                  ]}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="medium" style={{ color: item.value === '' ? colors.muted : active ? '#7dd3fc' : colors.ink }} numberOfLines={1}>
                      {item.label}
                    </Text>
                    {item.sublabel ? (
                      <Text variant="faint" style={{ marginTop: 2 }} numberOfLines={1}>
                        {item.sublabel}
                      </Text>
                    ) : null}
                  </View>
                  {active ? <Check size={18} color={colors.accent} /> : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}
