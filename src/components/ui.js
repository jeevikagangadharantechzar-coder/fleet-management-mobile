import { useState } from 'react';
import { ActivityIndicator, Pressable, Text as RNText, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CircleAlert, Inbox } from 'lucide-react-native';
import { badgeColors, colors, fonts, rgba } from '../theme';

/* -------------------------------------------------------------------------
 * UI kit matching the web app's components (Button, Badge, GlassPanel,
 * FormField, PageHeader, EmptyState). All screens build from these.
 * ---------------------------------------------------------------------- */

/** Text in the app font (Inter) and ink colour. variant: body | muted | faint | title | display */
export function Text({ variant = 'body', style, ...props }) {
  return <RNText style={[textVariants[variant], style]} {...props} />;
}

const textVariants = StyleSheet.create({
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.ink },
  medium: { fontFamily: fonts.medium, fontSize: 14, color: colors.ink },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  faint: { fontFamily: fonts.regular, fontSize: 12, color: colors.faint },
  title: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  display: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, letterSpacing: -0.3 },
  label: { fontFamily: fonts.medium, fontSize: 11, color: colors.muted, letterSpacing: 0.8, textTransform: 'uppercase' },
});

/** Subtle top highlight that gives panels an "edge light" (web .edge-light). */
export function EdgeLight() {
  return (
    <LinearGradient
      colors={['transparent', 'rgba(56,189,248,0.45)', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{ position: 'absolute', top: 0, left: '12%', right: '12%', height: 1 }}
      pointerEvents="none"
    />
  );
}

/** Content panel (web .glass-panel). Optional header with icon chip, title, subtitle and action. */
export function Panel({ title, subtitle, icon: Icon, iconColor = colors.accent, action, children, style, bodyStyle, onPress }) {
  const Wrapper = onPress ? Pressable : View;
  const wrapperStyle = onPress ? ({ pressed }) => [s.panel, pressed && { backgroundColor: colors.elevated }, style] : [s.panel, style];
  return (
    <Wrapper onPress={onPress} style={wrapperStyle}>
      <EdgeLight />
      {title || action ? (
        <View style={s.panelHeader}>
          <View style={[s.row, { flex: 1, minWidth: 0 }]}>
            {Icon ? (
              <View style={s.iconChip}>
                <Icon size={18} color={iconColor} />
              </View>
            ) : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              {title ? (
                <Text variant="title" numberOfLines={1}>
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text variant="faint" style={{ color: colors.muted, marginTop: 2 }} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>
          {action}
        </View>
      ) : null}
      <View style={bodyStyle === undefined ? { padding: 16 } : bodyStyle}>{children}</View>
    </Wrapper>
  );
}

const BUTTONS = {
  primary: { grad: ['#38bdf8', '#0284c7'], ledge: '#075985', border: 'rgba(125,211,252,0.3)', fg: colors.abyss },
  success: { grad: ['#22c55e', '#15803d'], ledge: '#14532d', border: 'rgba(134,239,172,0.25)', fg: '#fff' },
  danger: { grad: ['#ef4444', '#b91c1c'], ledge: '#7f1d1d', border: 'rgba(252,165,165,0.25)', fg: '#fff' },
  secondary: { grad: ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.03)'], ledge: 'rgba(0,0,0,0.6)', border: colors.lineStrong, fg: colors.ink, base: colors.surface },
};

/** 3D button: raised on a darker "ledge" that compresses when pressed (web components/ui/Button.jsx). */
export function Button({ title, onPress, variant = 'primary', size = 'md', loading, disabled, icon: Icon, style }) {
  const v = BUTTONS[variant] || BUTTONS.secondary;
  const inactive = disabled || loading;
  const pad = size === 'sm' ? { paddingVertical: 7, paddingHorizontal: 12 } : { paddingVertical: 12, paddingHorizontal: 16 };
  const fontSize = size === 'sm' ? 12 : 14;
  return (
    <Pressable onPress={onPress} disabled={inactive} style={[{ opacity: inactive ? 0.5 : 1 }, style]}>
      {({ pressed }) => (
        <View style={{ borderRadius: 12, backgroundColor: v.ledge, paddingBottom: pressed ? 1 : 4, marginTop: pressed ? 3 : 0 }}>
          <LinearGradient
            colors={v.grad}
            style={[s.button, pad, { borderColor: v.border, backgroundColor: v.base }]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={v.fg} />
            ) : (
              Icon && <Icon size={size === 'sm' ? 14 : 16} color={v.fg} strokeWidth={2.2} />
            )}
            {title ? <RNText style={{ fontFamily: fonts.semibold, fontSize, color: v.fg }}>{title}</RNText> : null}
          </LinearGradient>
        </View>
      )}
    </Pressable>
  );
}

/** Form field with label, optional leading icon and trailing element (web FormField + .form-input). */
export function Field({ label, error, hint, icon: Icon, right, style, inputStyle, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ marginBottom: 16 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      {/* Focus only changes colours: changing shadow/elevation here makes Android rebuild the
          view, which blurs the input and closes the keyboard immediately. */}
      <View
        style={[
          s.inputWrap,
          { borderColor: error ? 'rgba(239,68,68,0.6)' : focused ? 'rgba(56,189,248,0.6)' : colors.line, backgroundColor: focused ? colors.deep : 'rgba(11,18,32,0.8)' },
          props.multiline && { alignItems: 'flex-start' },
        ]}
      >
        {Icon ? <Icon size={16} color={focused ? colors.accent : colors.faint} style={{ marginRight: 10, marginTop: props.multiline ? 12 : 0 }} /> : null}
        <TextInput
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[s.input, props.multiline && { minHeight: 84, textAlignVertical: 'top' }, inputStyle]}
          {...props}
        />
        {right}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text variant="faint" style={{ marginTop: 5 }}>{hint}</Text> : null}
    </View>
  );
}

/** Status pill with a leading dot (web components/ui/Badge.jsx). */
export function Badge({ label, color = 'gray', dot = true, style }) {
  const c = badgeColors[color] || badgeColors.gray;
  return (
    <View style={[s.badge, { backgroundColor: rgba(c.base, 0.1), borderColor: rgba(c.base, 0.25) }, style]}>
      {dot ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: `rgb(${c.base})` }} /> : null}
      <RNText style={{ fontFamily: fonts.medium, fontSize: 12, color: c.text }} numberOfLines={1}>
        {label}
      </RNText>
    </View>
  );
}

/** Eyebrow + display title + subtitle (web components/ui/PageHeader.jsx). */
export function PageHeader({ eyebrow, title, subtitle, right }) {
  return (
    <View style={[s.row, { justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 }]}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={s.eyebrow}>{eyebrow}</Text> : null}
        <Text variant="display">{title}</Text>
        {subtitle ? <Text variant="muted" style={{ marginTop: 6, fontSize: 14 }}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** Icon in a tile + title + text (web dashboard EmptyState). */
export function EmptyState({ icon: Icon = Inbox, title, text, style }) {
  return (
    <View style={[{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: 24 }, style]}>
      <View style={[s.iconChip, { width: 48, height: 48, borderRadius: 16, marginRight: 0, marginBottom: 10 }]}>
        <Icon size={20} color={colors.faint} />
      </View>
      <Text variant="medium" style={{ textAlign: 'center' }}>{title}</Text>
      {text ? <Text variant="faint" style={{ color: colors.muted, textAlign: 'center', marginTop: 4, lineHeight: 18, maxWidth: 280 }}>{text}</Text> : null}
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text variant="muted" style={{ marginTop: 12 }}>Loading…</Text>
    </View>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <View style={s.errorBanner}>
      <CircleAlert size={16} color="#fca5a5" style={{ marginRight: 10 }} />
      <Text style={{ color: '#fecaca', flex: 1, fontSize: 13 }}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={() => onRetry()} hitSlop={8}>
          <Text style={{ color: colors.accent, fontFamily: fonts.semibold, marginLeft: 10 }}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Label / value line used in detail panels. */
export function InfoRow({ icon: Icon, label, value, onPress, last }) {
  const content = (
    <View style={[s.infoRow, !last && { borderBottomWidth: 1, borderBottomColor: colors.line }]}>
      {Icon ? <Icon size={16} color={colors.faint} style={{ marginRight: 10, marginTop: 1 }} /> : null}
      <Text variant="muted" style={{ width: 104 }}>{label}</Text>
      <Text variant="medium" style={[{ flex: 1, fontSize: 13 }, onPress && { color: colors.accent }]}>
        {value === undefined || value === null || value === '' ? '—' : String(value)}
      </Text>
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

/** Pill-shaped selectable chip (filters, categories). */
export function Chip({ label, active, onPress, icon: Icon }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        s.chip,
        active && { backgroundColor: 'rgba(56,189,248,0.12)', borderColor: 'rgba(56,189,248,0.45)' },
      ]}
    >
      {Icon ? <Icon size={14} color={active ? colors.accent : colors.muted} /> : null}
      <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: active ? '#7dd3fc' : colors.muted }}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  iconChip: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(11,18,32,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, borderWidth: 1 },
  label: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, marginBottom: 7 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(11,18,32,0.8)',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.ink, paddingVertical: 12 },
  error: { fontFamily: fonts.regular, color: '#fca5a5', fontSize: 12, marginTop: 5 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, borderWidth: 1, alignSelf: 'flex-start' },
  eyebrow: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2.2, color: colors.accent, textTransform: 'uppercase', marginBottom: 6 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderColor: 'rgba(239,68,68,0.3)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  divider: { height: 1, backgroundColor: colors.line },
});
