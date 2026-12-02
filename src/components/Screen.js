import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme';

/*
 * Ambient background like the web app (components/cinematic/AmbientBackground.jsx):
 * radial-style wash from the top, a faint technical grid and the horizon glow line
 * (no round light circles). Static (no animation) to keep phones fast.
 */
const GRID = 56;

export function AmbientBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#0f1d36', colors.abyss]} locations={[0, 0.62]} style={StyleSheet.absoluteFill} />
      {/* Technical grid, fading out downwards */}
      <View style={[StyleSheet.absoluteFill, { opacity: 0.5 }]}>
        {Array.from({ length: 14 }, (_, i) => (
          <View key={`h${i}`} style={[styles.hLine, { top: i * GRID, opacity: 1 - i / 14 }]} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <View key={`v${i}`} style={[styles.vLine, { left: i * GRID }]} />
        ))}
        <LinearGradient colors={['transparent', colors.abyss]} locations={[0.1, 0.75]} style={StyleSheet.absoluteFill} />
      </View>
      {/* Horizon glow line */}
      <LinearGradient
        colors={['transparent', 'rgba(56,189,248,0.25)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: '58%', left: 0, right: 0, height: 1 }}
      />
    </View>
  );
}

/** Full-screen page with the ambient background. `scroll` wraps content in a ScrollView. */
export default function Screen({ children, scroll = true, refreshControl, contentStyle, keyboardShouldPersistTaps = 'handled' }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.abyss }}>
      <AmbientBackground />
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ padding: 16, paddingBottom: 48 }, contentStyle]}
          refreshControl={refreshControl}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hLine: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(148,163,184,0.12)' },
  vLine: { position: 'absolute', top: 0, height: 14 * GRID, width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(148,163,184,0.12)' },
});
