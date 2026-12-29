import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

const webOrbBlur =
  Platform.OS === 'web'
    ? ({ filter: 'blur(54px)' } as object)
    : undefined;

export function LiquidBackdrop() {
  const { isDark } = useTheme();

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={
          isDark
            ? ['#17100E', '#120D0C', '#1D1310']
            : ['#FFF2E8', '#FFFBF8', '#FFE8D9']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top-left warm peach orb */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(240, 131, 100, 0.24)', 'rgba(240, 131, 100, 0)']
            : ['rgba(250, 122, 88, 0.30)', 'rgba(248, 184, 142, 0.04)']
        }
        start={{ x: 0.2, y: 0.2 }}
        end={{ x: 0.9, y: 0.9 }}
        style={[styles.orbTopLeft, webOrbBlur]}
      />

      {/* Mid-right golden apricot orb */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(246, 186, 123, 0.16)', 'rgba(246, 186, 123, 0)']
            : ['rgba(246, 186, 123, 0.34)', 'rgba(255, 240, 230, 0.02)']
        }
        start={{ x: 0.3, y: 0.2 }}
        end={{ x: 0.9, y: 0.9 }}
        style={[styles.orbMidRight, webOrbBlur]}
      />

      {/* Bottom-left soft coral orb */}
      <LinearGradient
        colors={
          isDark
            ? ['rgba(229, 109, 78, 0.18)', 'rgba(229, 109, 78, 0)']
            : ['rgba(248, 184, 142, 0.32)', 'rgba(255, 250, 246, 0.02)']
        }
        start={{ x: 0.2, y: 0.2 }}
        end={{ x: 0.85, y: 0.85 }}
        style={[styles.orbBottomLeft, webOrbBlur]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orbTopLeft: {
    position: 'absolute',
    top: -90,
    left: -80,
    width: 320,
    height: 320,
    borderRadius: 999,
  },
  orbMidRight: {
    position: 'absolute',
    top: '28%',
    right: -95,
    width: 300,
    height: 300,
    borderRadius: 999,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -100,
    left: '10%',
    width: 340,
    height: 340,
    borderRadius: 999,
  },
});
