import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { accents, colors, fonts, rgba } from '../theme';
import { EdgeLight, Text } from './ui';

/** KPI card (web components/cinematic/AnimatedMetricCard.jsx): label, glowing icon chip, big number, description. */
export default function MetricCard({ label, value, icon: Icon, description, accent = 'sky', style }) {
  const a = accents[accent] || accents.sky;
  return (
    <View
      style={[
        {
          flex: 1,
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.line,
          padding: 14,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {/* Accent glow in the corner */}
      <LinearGradient colors={[rgba(a.rgb, 0.14), 'transparent']} start={{ x: 1, y: 0 }} end={{ x: 0.3, y: 0.8 }} style={{ position: 'absolute', top: 0, right: 0, width: 140, height: 120 }} />
      <EdgeLight />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <Text variant="label" style={{ flex: 1 }} numberOfLines={2}>
          {label}
        </Text>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: rgba(a.rgb, 0.3),
            backgroundColor: rgba(a.rgb, 0.1),
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: `rgb(${a.rgb})`,
            shadowOpacity: 0.6,
            shadowRadius: 12,
            elevation: 0,
          }}
        >
          <Icon size={18} color={a.text} />
        </View>
      </View>
      <Text style={{ fontFamily: fonts.display, fontSize: 28, color: colors.ink, marginTop: 10, letterSpacing: -0.5 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {value ?? 0}
      </Text>
      {description ? (
        <Text variant="faint" style={{ color: colors.muted, marginTop: 4, lineHeight: 16 }} numberOfLines={2}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}
