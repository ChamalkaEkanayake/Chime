import { LinearGradient } from 'expo-linear-gradient';
import React, { useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect } from 'react-native-svg';

import type { ChatWallpaperId } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';

interface ChatWallpaperProps {
  wallpaperId?: ChatWallpaperId;
  customUri?: string;
}

export function ChatWallpaper({ wallpaperId, customUri }: ChatWallpaperProps) {
  const { isDark, wallpaper, customWallpapers, wallpaperDim } = useTheme();
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const activeId = wallpaperId ?? wallpaper;

  const subtleCanvasTint = isDark
    ? 'rgba(23, 18, 16, 0.48)'
    : 'rgba(255, 250, 246, 0.42)';

  if (activeId.startsWith('custom_')) {
    const matchedUri =
      customUri ?? customWallpapers.find((item) => item.id === activeId)?.uri;
    if (matchedUri) {
      const scrimOpacity =
        wallpaperDim === 'clear'
          ? isDark
            ? 0.2
            : 0.06
          : wallpaperDim === 'deep'
            ? isDark
              ? 0.56
              : 0.42
            : isDark
              ? 0.36
              : 0.2;

      return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Image
            source={{ uri: matchedUri }}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: `rgba(16, 11, 10, ${scrimOpacity})` },
            ]}
          />
        </View>
      );
    }
  }

  if (activeId === 'peach_glow') {
    return (
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ['#2B1C17', '#1D1512', '#14100F']
            : ['#FFE6D6', '#FFF3EB', '#FFFDFB']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    );
  }

  if (activeId === 'warm_sunset') {
    return (
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ['#38211A', '#241814', '#16110F']
            : ['#FCDAC6', '#FBE7DA', '#FFF6EF']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0.4, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    );
  }

  if (
    activeId === 'peach_dots' ||
    activeId === 'soft_grid' ||
    activeId === 'diagonal_waves'
  ) {
    const patternId = `chime-wp-${activeId}-${safeId}`;
    const strokeOrFill = isDark
      ? 'rgba(244, 162, 120, 0.13)'
      : 'rgba(246, 125, 92, 0.15)';
    const softAccent = isDark
      ? 'rgba(246, 186, 123, 0.08)'
      : 'rgba(248, 184, 142, 0.18)';

    return (
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: subtleCanvasTint },
        ]}
      >
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            {activeId === 'peach_dots' && (
              <Pattern
                id={patternId}
                width={26}
                height={26}
                patternUnits="userSpaceOnUse"
              >
                <Circle cx={7} cy={7} r={2.2} fill={strokeOrFill} />
                <Circle cx={20} cy={20} r={1.6} fill={softAccent} />
              </Pattern>
            )}

            {activeId === 'soft_grid' && (
              <Pattern
                id={patternId}
                width={28}
                height={28}
                patternUnits="userSpaceOnUse"
              >
                <Path
                  d="M 28 0 L 0 0 0 28"
                  fill="none"
                  stroke={strokeOrFill}
                  strokeWidth={1}
                />
                <Circle cx={0} cy={0} r={1.5} fill={softAccent} />
              </Pattern>
            )}

            {activeId === 'diagonal_waves' && (
              <Pattern
                id={patternId}
                width={48}
                height={24}
                patternUnits="userSpaceOnUse"
              >
                <Path
                  d="M 0 12 Q 12 2 24 12 T 48 12"
                  fill="none"
                  stroke={strokeOrFill}
                  strokeWidth={1.5}
                />
                <Path
                  d="M 0 22 Q 12 14 24 22 T 48 22"
                  fill="none"
                  stroke={softAccent}
                  strokeWidth={1.1}
                />
              </Pattern>
            )}
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </Svg>
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: subtleCanvasTint }]}
    />
  );
}
