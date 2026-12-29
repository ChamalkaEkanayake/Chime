import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { Message } from '@/types/chat';

export const QUICK_REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🙏'] as const;

interface MessageActionsModalProps {
  message: Message | null;
  currentUserId: string;
  senderName: string;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onCopy: () => void;
  onDelete: () => void;
}

export function MessageActionsModal({
  message,
  currentUserId,
  senderName,
  onClose,
  onReact,
  onReply,
  onCopy,
  onDelete,
}: MessageActionsModalProps) {
  const { colors } = useTheme();

  if (!message) return null;

  const userReactedEmojis = new Set(
    (message.reactions ?? [])
      .filter((r) => r.userId === currentUserId)
      .map((r) => r.emoji)
  );

  return (
    <Modal
      visible={Boolean(message)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
      >
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Message Preview */}
          <View
            style={[
              styles.previewBox,
              {
                backgroundColor: colors.surfaceMuted,
                borderLeftColor: colors.primary,
              },
            ]}
          >
            <Text style={[styles.previewSender, { color: colors.primary }]}>
              {senderName}
            </Text>
            <Text
              numberOfLines={2}
              style={[styles.previewText, { color: colors.textSecondary }]}
            >
              {message.text}
            </Text>
          </View>

          {/* Emoji Reaction Strip */}
          <View
            style={[
              styles.emojiRow,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            {QUICK_REACTIONS.map((emoji) => {
              const active = userReactedEmojis.has(emoji);
              return (
                <Pressable
                  key={emoji}
                  onPress={() => {
                    onReact(emoji);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.emojiBtn,
                    active && {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primary,
                      borderWidth: 1,
                    },
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <Text style={styles.emojiText}>{emoji}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                onReply();
                onClose();
              }}
              style={({ pressed }) => [
                styles.actionRow,
                {
                  backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
                  borderBottomColor: colors.divider,
                },
              ]}
            >
              <Ionicons
                name="arrow-undo-outline"
                size={20}
                color={colors.text}
              />
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                Reply
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onCopy();
                onClose();
              }}
              style={({ pressed }) => [
                styles.actionRow,
                {
                  backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
                  borderBottomColor: colors.divider,
                },
              ]}
            >
              <Ionicons name="copy-outline" size={20} color={colors.text} />
              <Text style={[styles.actionLabel, { color: colors.text }]}>
                Copy Text
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onDelete();
                onClose();
              }}
              style={({ pressed }) => [
                styles.actionRow,
                styles.actionRowLast,
                {
                  backgroundColor: pressed ? colors.dangerSoft : 'transparent',
                },
              ]}
            >
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
              <Text style={[styles.actionLabel, { color: colors.danger }]}>
                Delete Message
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 340,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  previewBox: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderLeftWidth: 3,
    gap: 2,
  },
  previewSender: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewText: {
    fontSize: 13,
    lineHeight: 18,
  },
  emojiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  emojiBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiText: {
    fontSize: 22,
  },
  actions: {
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionRowLast: {
    borderBottomWidth: 0,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
