import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import type { MessageAnchorRect } from '@/components/MessageBubble';

import {
  getGlassTokens,
  glassShadow,
  glassWebBlur,
  glassWebModalBackdropBlur,
  glassWebSubtleBlur,
  radii,
  spacing,
} from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { getMessagePreviewText } from '@/services/mockChatService';
import type { DeleteMessageMode, Message } from '@/types/chat';

export const QUICK_REACTIONS = ['❤️', '😂', '👍', '😮', '😢', '🙏'] as const;

const SHEET_WIDTH = 256;

interface MessageActionsModalProps {
  message: Message | null;
  anchor?: MessageAnchorRect | null;
  currentUserId: string;
  senderName: string;
  onClose: () => void;
  onReact: (emoji: string) => void;
  onReply: () => void;
  onForward: () => void;
  onEdit: () => void;
  onToggleStar: () => void;
  onCopy: () => void;
  onDelete: (mode: DeleteMessageMode) => void;
}

export function MessageActionsModal({
  message,
  anchor,
  currentUserId,
  senderName,
  onClose,
  onReact,
  onReply,
  onForward,
  onEdit,
  onToggleStar,
  onCopy,
  onDelete,
}: MessageActionsModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const { width: screenW, height: screenH } = useWindowDimensions();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [sheetHeight, setSheetHeight] = useState(290);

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
  const canForward = !isDeleted && !message.isViewOnce;
  const canEdit =
    isMine &&
    !isDeleted &&
    !message.isViewOnce &&
    Boolean(message.text?.trim());

  const handleConfirmDelete = (mode: DeleteMessageMode) => {
    setConfirmingDelete(false);
    onDelete(mode);
    onClose();
  };

  let anchoredPositionStyle:
    | { position: 'absolute'; top: number; left: number; width: number }
    | undefined;

  if (anchor) {
    const rawLeft = isMine
      ? anchor.x + anchor.width - SHEET_WIDTH
      : anchor.x;
    const clampedLeft = Math.max(
      12,
      Math.min(screenW - SHEET_WIDTH - 12, rawLeft)
    );

    const belowTop = anchor.y + anchor.height + 6;
    const aboveTop = anchor.y - sheetHeight - 6;
    let chosenTop: number;
    if (belowTop + sheetHeight <= screenH - 14) {
      chosenTop = belowTop;
    } else if (aboveTop >= 14) {
      chosenTop = aboveTop;
    } else {
      chosenTop = Math.max(14, Math.min(screenH - sheetHeight - 14, belowTop));
    }

    anchoredPositionStyle = {
      position: 'absolute',
      top: chosenTop,
      left: clampedLeft,
      width: SHEET_WIDTH,
    };
  }

  return (
    <Modal
      visible={Boolean(message)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={[
          styles.backdrop,
          glassWebModalBackdropBlur,
          { backgroundColor: colors.overlay },
        ]}
      >
        <Pressable
          onPress={() => {}}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeight) > 2) {
              setSheetHeight(h);
            }
          }}
          style={[
            styles.sheet,
            glassShadow,
            glassWebBlur,
            anchoredPositionStyle,
            {
              backgroundColor: glass.modalBg,
              borderColor: glass.cardBorder,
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
                    size={16}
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
                      size={16}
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
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.pillBg,
                      borderColor: glass.cardBorder,
                      borderWidth: 1,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={16}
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
                  glassWebSubtleBlur,
                  {
                    backgroundColor: glass.inputBg,
                    borderLeftColor: colors.primary,
                  },
                ]}
              >
                <Text style={[styles.previewSender, { color: colors.primary }]}>
                  {senderName}
                </Text>
                <Text
                  numberOfLines={1}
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
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.elevatedBg,
                      borderColor: glass.cardBorder,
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
                            backgroundColor: glass.pillActiveBg,
                            borderColor: glass.pillActiveBorder,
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
                          ? glass.pillBg
                          : 'transparent',
                        borderBottomColor: glass.cardBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="arrow-undo-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text style={[styles.actionLabel, { color: colors.text }]}>
                      Reply
                    </Text>
                  </Pressable>
                )}

                {canForward && (
                  <Pressable
                    onPress={() => {
                      onForward();
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.actionRow,
                      {
                        backgroundColor: pressed
                          ? glass.pillBg
                          : 'transparent',
                        borderBottomColor: glass.cardBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="arrow-redo-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text style={[styles.actionLabel, { color: colors.text }]}>
                      Forward
                    </Text>
                  </Pressable>
                )}

                {canEdit && (
                  <Pressable
                    onPress={() => {
                      onEdit();
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.actionRow,
                      {
                        backgroundColor: pressed
                          ? glass.pillBg
                          : 'transparent',
                        borderBottomColor: glass.cardBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="pencil-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text style={[styles.actionLabel, { color: colors.text }]}>
                      Edit message
                    </Text>
                  </Pressable>
                )}

                {!isDeleted && (
                  <Pressable
                    onPress={() => {
                      onToggleStar();
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.actionRow,
                      {
                        backgroundColor: pressed
                          ? glass.pillBg
                          : 'transparent',
                        borderBottomColor: glass.cardBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name={message.isStarred ? 'star' : 'star-outline'}
                      size={16}
                      color={message.isStarred ? colors.primary : colors.text}
                    />
                    <Text style={[styles.actionLabel, { color: colors.text }]}>
                      {message.isStarred ? 'Unstar message' : 'Star message'}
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
                          ? glass.pillBg
                          : 'transparent',
                        borderBottomColor: glass.cardBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="copy-outline"
                      size={16}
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
                    size={16}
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
    maxWidth: 256,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 9,
    gap: spacing.sm,
  },
  previewBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderLeftWidth: 2.5,
    gap: 1,
  },
  previewSender: {
    fontSize: 11,
    fontWeight: '700',
  },
  previewText: {
    fontSize: 12,
    lineHeight: 16,
  },
  emojiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  emojiBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiText: {
    fontSize: 17,
  },
  actions: {
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8.5,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionRowLast: {
    borderBottomWidth: 0,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  deleteConfirmWrap: {
    gap: spacing.sm,
    padding: 2,
  },
  deleteHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  deleteIconCircle: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteHeaderText: {
    flex: 1,
    gap: 2,
  },
  deleteTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  deleteSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  deleteButtons: {
    gap: 6,
  },
  deleteChoiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: radii.md,
  },
  deleteChoiceText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cancelBtn: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
