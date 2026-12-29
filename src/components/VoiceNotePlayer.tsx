import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { VoiceNoteData } from '@/types/chat';
import { formatDurationSeconds } from '@/utils/formatTime';

interface VoiceNotePlayerProps {
  voiceNote: VoiceNoteData;
  isMine: boolean;
}

export function VoiceNotePlayer({ voiceNote, isMine }: VoiceNotePlayerProps) {
  const { colors } = useTheme();
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const totalMs = Math.max(1000, voiceNote.durationSeconds * 1000);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= totalMs) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [isPlaying, totalMs]);

  const progress = Math.min(1, elapsedMs / totalMs);
  const displaySeconds = isPlaying
    ? Math.ceil(elapsedMs / 1000)
    : voiceNote.durationSeconds;

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const bars = voiceNote.waveform;
  const activeBarCount = Math.round(progress * bars.length);

  return (
    <View style={styles.container}>
      <Pressable
        onPress={togglePlay}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause voice note' : 'Play voice note'}
        style={({ pressed }) => [
          styles.playBtn,
          {
            backgroundColor: isMine
              ? 'rgba(255, 255, 255, 0.24)'
              : colors.primarySoft,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Ionicons
          name={isPlaying ? 'pause' : 'play'}
          size={17}
          color={isMine ? '#FFFFFF' : colors.primary}
          style={!isPlaying ? styles.playIconOffset : undefined}
        />
      </Pressable>

      <View style={styles.waveWrap}>
        <View style={styles.barsRow}>
          {bars.map((heightRatio, index) => {
            const filled = isPlaying && index < activeBarCount;
            const barHeight = Math.max(5, Math.round(heightRatio * 24));
            return (
              <View
                key={index}
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor: isMine
                      ? filled
                        ? '#FFFFFF'
                        : 'rgba(255, 255, 255, 0.5)'
                      : filled
                        ? colors.primary
                        : colors.textMuted,
                  },
                ]}
              />
            );
          })}
        </View>
        <View style={styles.metaLine}>
          <Ionicons
            name="mic"
            size={11}
            color={isMine ? 'rgba(255,255,255,0.8)' : colors.primary}
          />
          <Text
            style={[
              styles.duration,
              {
                color: isMine ? 'rgba(255, 255, 255, 0.9)' : colors.textSecondary,
              },
            ]}
          >
            {formatDurationSeconds(displaySeconds)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 200,
    paddingVertical: 2,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconOffset: {
    marginLeft: 2,
  },
  waveWrap: {
    flex: 1,
    gap: 4,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    height: 26,
  },
  bar: {
    width: 3,
    borderRadius: radii.full,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  duration: {
    fontSize: 11,
    fontWeight: '600',
  },
});
