import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { getMessagePreviewText } from '@/services/mockChatService';
import type { DeleteMessageMode, Message } from '@/types/chat';

export const QUICK_REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🙏'] as const;

interface MessageActionsModalProps {
  message: Message | null;
  currentUserId: string;
  senderName: string;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onCopy: () => void;
  onDelete: (mode: DeleteMessageMode) => void;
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
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!message) return null;

  const isMine = message.senderId === currentUserId;
  const isDeleted = Boolean(message.isDeletedForEveryone);
  const canDeleteForEveryone = isMine && !isDeleted;

  const userReactedEmojis = new Set(
    (message.reactions ?? [])
      .filter((r) => r.userId === currentUserId)
      .map((r) => r.emoji)
  );
  const previewLabel = getMessagePreviewText(message) ?? '';
  const canCopy = !isDeleted && Boolean(message.text?.trim());

  const handleConfirmDelete = (mode: DeleteMessageMode) => {
    setConfirmingDelete(false);
    onDelete(mode);
    onClose();
  };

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
          {confirmingDelete ? (
            <View style={styles.deleteConfirmWrap}>
              <View style={styles.deleteHeader}>
                <View
                  style={[
                    styles.deleteIconCircle,
                    { backgroundColor: colors.dangerSoft },
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={colors.danger}
                  />
                </View>
                <View style={styles.deleteHeaderText}>
                  <Text style={[styles.deleteTitle, { color: colors.text }]}>
                    Delete message?
                  </Text>
                  <Text
                    style={[
                      styles.deleteSubtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {canDeleteForEveryone
                      ? 'Choose whether to delete only from your device or for everyone.'
                      : 'This removes the message from your chat history.'}
                  </Text>
                </View>
              </View>

              <View style={styles.deleteButtons}>
                {canDeleteForEveryone && (
                  <Pressable
                    onPress={() => handleConfirmDelete('for_everyone')}
                    style={({ pressed }) => [
                      styles.deleteChoiceBtn,
                      {
                        backgroundColor: colors.dangerSoft,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="people-outline"
                      size={18}
                      color={colors.danger}
                    />
                    <Text
                      style={[
                        styles.deleteChoiceText,
                        { color: colors.danger },
                      ]}
                    >
                      Delete for everyone
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => handleConfirmDelete('for_me')}
                  style={({ pressed }) => [
                    styles.deleteChoiceBtn,
                    {
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      borderWidth: 1,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={colors.text}
                  />
                  <Text
                    style={[styles.deleteChoiceText, { color: colors.text }]}
                  >
                    Delete for me
                  </Text>
                </Pressable>

                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.cancelBtn,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <Text
                    style={[
                      styles.cancelText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Cancel
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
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
                  {previewLabel}
                </Text>
              </View>

              {/* Emoji Reaction Strip */}
              {!isDeleted && (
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
              )}

              {/* Action Buttons */}
              <View style={styles.actions}>
                {!isDeleted && (
                  <Pressable
                    onPress={() => {
                      onReply();
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.actionRow,
                      {
                        backgroundColor: pressed
                          ? colors.surfaceMuted
                          : 'transparent',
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
                )}

                {canCopy && (
                  <Pressable
                    onPress={() => {
                      onCopy();
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.actionRow,
                      {
                        backgroundColor: pressed
                          ? colors.surfaceMuted
                          : 'transparent',
                        borderBottomColor: colors.divider,
                      },
                    ]}
                  >
                    <Ionicons
                      name="copy-outline"
                      size={20}
                      color={colors.text}
                    />
                    <Text style={[styles.actionLabel, { color: colors.text }]}>
                      Copy Text
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => setConfirmingDelete(true)}
                  style={({ pressed }) => [
                    styles.actionRow,
                    styles.actionRowLast,
                    {
                      backgroundColor: pressed
                        ? colors.dangerSoft
                        : 'transparent',
                    },
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={colors.danger}
                  />
                  <Text style={[styles.actionLabel, { color: colors.danger }]}>
                    Delete Message
                  </Text>
                </Pressable>
              </View>
            </>
          )}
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
  deleteConfirmWrap: {
    gap: spacing.md,
    padding: spacing.xs,
  },
  deleteHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  deleteIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteHeaderText: {
    flex: 1,
    gap: 4,
  },
  deleteTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  deleteSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  deleteButtons: {
    gap: spacing.sm,
  },
  deleteChoiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 44,
    borderRadius: radii.md,
  },
  deleteChoiceText: {
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtn: {
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
