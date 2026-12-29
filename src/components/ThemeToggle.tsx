import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import {
  getGlassTokens,
  glassWebSubtleBlur,
  radii,
  spacing,
} from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { isDark, colors, toggleTheme } = useTheme();
  const glass = getGlassTokens(isDark);

  return (
    <Pressable
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityLabel={
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      }
      style={({ pressed }) => [
        styles.button,
        compact && styles.compactButton,
        glassWebSubtleBlur,
        {
          backgroundColor: glass.pillBg,
          borderColor: glass.cardBorder,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <Ionicons
        name={isDark ? 'sunny-outline' : 'moon-outline'}
        size={18}
        color={colors.primary}
      />
      {!compact && (
        <Text style={[styles.label, { color: colors.text }]}>
          {isDark ? 'Light' : 'Dark'}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  compactButton: {
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});
