import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import {
  getGlassTokens,
  glassShadow,
  glassWebBlur,
  glassWebModalBackdropBlur,
  radii,
  spacing,
} from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { ConversationPreview } from '@/types/chat';

interface ChatActionsModalProps {
  preview: ConversationPreview | null;
  onClose: () => void;
  onTogglePin: () => void;
  onToggleMute: () => void;
  onToggleArchive: () => void;
  onDeleteChat: () => void;
}

export function ChatActionsModal({
  preview,
  onClose,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onDeleteChat,
}: ChatActionsModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!preview) return null;

  const { conversation, peer } = preview;
  const isPinned = Boolean(conversation.isPinned);
  const isMuted = Boolean(conversation.isMuted);
  const isArchived = Boolean(conversation.isArchived);

  return (
    <Modal
      visible={Boolean(preview)}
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
          style={[
            styles.sheet,
            glassShadow,
            glassWebBlur,
            {
              backgroundColor: glass.modalBg,
              borderColor: glass.cardBorder,
            },
          ]}
        >
          {/* Chat Peer Header */}
          <View
            style={[
              styles.peerHeader,
              { borderBottomColor: glass.cardBorder },
            ]}
          >
            <Avatar
              name={peer.displayName}
              color={peer.avatarColor}
              size={44}
              isOnline={peer.isOnline}
            />
            <View style={styles.peerMeta}>
              <Text
                numberOfLines={1}
                style={[styles.peerName, { color: colors.text }]}
              >
                {peer.displayName}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.peerHandle, { color: colors.textSecondary }]}
              >
                @{peer.username}
              </Text>
            </View>
          </View>

          {confirmingDelete ? (
            <View style={styles.confirmWrap}>
              <Text style={[styles.confirmTitle, { color: colors.text }]}>
                Delete chat with {peer.displayName}?
              </Text>
              <Text
                style={[styles.confirmSub, { color: colors.textSecondary }]}
              >
                All messages in this conversation will be removed from your
                chats list.
              </Text>

              <View style={styles.confirmBtns}>
                <Pressable
                  onPress={() => {
                    onDeleteChat();
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.confirmDeleteBtn,
                    {
                      backgroundColor: colors.dangerSoft,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                  <Text
                    style={[styles.confirmDeleteText, { color: colors.danger }]}
                  >
                    Delete Chat
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setConfirmingDelete(false)}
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
            <View style={styles.optionsList}>
              <Pressable
                onPress={() => {
                  onTogglePin();
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed
                      ? glass.pillBg
                      : 'transparent',
                    borderBottomColor: glass.cardBorder,
                  },
                ]}
              >
                <Ionicons
                  name={isPinned ? 'pin' : 'pin-outline'}
                  size={20}
                  color={isPinned ? colors.primary : colors.text}
                />
                <Text style={[styles.optionLabel, { color: colors.text }]}>
                  {isPinned ? 'Unpin chat' : 'Pin chat'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  onToggleMute();
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed
                      ? glass.pillBg
                      : 'transparent',
                    borderBottomColor: glass.cardBorder,
                  },
                ]}
              >
                <Ionicons
                  name={
                    isMuted ? 'volume-high-outline' : 'volume-mute-outline'
                  }
                  size={20}
                  color={isMuted ? colors.primary : colors.text}
                />
                <Text style={[styles.optionLabel, { color: colors.text }]}>
                  {isMuted ? 'Unmute chat' : 'Mute chat'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  onToggleArchive();
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    backgroundColor: pressed
                      ? glass.pillBg
                      : 'transparent',
                    borderBottomColor: glass.cardBorder,
                  },
                ]}
              >
                <Ionicons
                  name="archive-outline"
                  size={20}
                  color={isArchived ? colors.primary : colors.text}
                />
                <Text style={[styles.optionLabel, { color: colors.text }]}>
                  {isArchived ? 'Unarchive chat' : 'Archive chat'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setConfirmingDelete(true)}
                style={({ pressed }) => [
                  styles.optionRow,
                  styles.optionLast,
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
                <Text style={[styles.optionLabel, { color: colors.danger }]}>
                  Delete chat
                </Text>
              </Pressable>
            </View>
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
    overflow: 'hidden',
  },
  peerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: 1,
  },
  peerMeta: {
    flex: 1,
    gap: 2,
  },
  peerName: {
    fontSize: 16,
    fontWeight: '800',
  },
  peerHandle: {
    fontSize: 13,
  },
  optionsList: {
    paddingVertical: spacing.xs,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionLast: {
    borderBottomWidth: 0,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  confirmWrap: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  confirmTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  confirmSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  confirmBtns: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  confirmDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 44,
    borderRadius: radii.md,
  },
  confirmDeleteText: {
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
