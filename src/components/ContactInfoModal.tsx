import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { Avatar } from '@/components/Avatar';
import { ChatLockPinModal } from '@/components/ChatLockPinModal';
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
import type { ConversationPreview, Message } from '@/types/chat';

interface ContactInfoModalProps {
  visible: boolean;
  preview: ConversationPreview;
  messages: Message[];
  isBlocked: boolean;
  hasLockPin: boolean;
  onClose: () => void;
  onFocusComposer: () => void;
  onOpenMedia: (message: Message) => void;
  onTogglePin: () => void;
  onToggleMute: () => void;
  onToggleArchive: () => void;
  onToggleBlock: () => void;
  onLockChat: (pin: string) => Promise<void>;
  onUnlockChat: () => Promise<void>;
  onLocked?: () => void;
  onDeleteChat: () => void;
}

export function ContactInfoModal({
  visible,
  preview,
  messages,
  isBlocked,
  hasLockPin,
  onClose,
  onFocusComposer,
  onOpenMedia,
  onTogglePin,
  onToggleMute,
  onToggleArchive,
  onToggleBlock,
  onLockChat,
  onUnlockChat,
  onLocked,
  onDeleteChat,
}: ContactInfoModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lockPinOpen, setLockPinOpen] = useState(false);

  const glassCardStyle = [
    styles.card,
    glassShadow,
    glassWebBlur,
    {
      backgroundColor: glass.cardBg,
      borderColor: glass.cardBorder,
    },
  ];

  const { conversation, peer } = preview;
  const isPinned = Boolean(conversation.isPinned);
  const isMuted = Boolean(conversation.isMuted);
  const isArchived = Boolean(conversation.isArchived);
  const isLocked = Boolean(conversation.isLocked);

  const sharedPhotos = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            Boolean(m.imageUri) &&
            !m.isViewOnce &&
            !m.isDeletedForEveryone
        )
        .reverse(),
    [messages]
  );

  const presenceLabel = isBlocked
    ? 'Blocked contact'
    : peer.isOnline
      ? 'Online'
      : `Last seen ${peer.lastSeen ?? 'recently'}`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          glassWebModalBackdropBlur,
          { backgroundColor: colors.overlay },
        ]}
      >
        <View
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
          {/* Top Bar */}
          <View
            style={[
              styles.topBar,
              glassWebBlur,
              {
                backgroundColor: glass.headerBg,
                borderBottomColor: glass.cardBorder,
              },
            ]}
          >
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [
                styles.closeBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Ionicons name="arrow-back" size={22} color={colors.text} />
            </Pressable>
            <Text style={[styles.topTitle, { color: colors.text }]}>
              Contact Info
            </Text>
            <View style={styles.topSpacer} />
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollBody}
            showsVerticalScrollIndicator={false}
          >
            {/* Hero Profile Card */}
            <View style={[glassCardStyle, styles.heroCard]}>
              <Avatar
                name={peer.displayName}
                color={peer.avatarColor}
                size={88}
                isOnline={!isBlocked && peer.isOnline}
              />
              <Text style={[styles.name, { color: colors.text }]}>
                {peer.displayName}
              </Text>
              <Text style={[styles.username, { color: colors.primary }]}>
                @{peer.username}
              </Text>
              <Text style={[styles.email, { color: colors.textSecondary }]}>
                {peer.email}
              </Text>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: isBlocked
                      ? colors.dangerSoft
                      : colors.primarySoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusPillText,
                    { color: isBlocked ? colors.danger : colors.primary },
                  ]}
                >
                  {presenceLabel}
                </Text>
              </View>

              {/* Quick Actions */}
              <View style={styles.quickRow}>
                <Pressable
                  onPress={() => {
                    onClose();
                    onFocusComposer();
                  }}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.pillBg,
                      borderColor: glass.cardBorder,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={[styles.quickLabel, { color: colors.text }]}>
                    Message
                  </Text>
                </Pressable>

                <Pressable
                  onPress={onToggleMute}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: isMuted
                        ? glass.pillActiveBg
                        : glass.pillBg,
                      borderColor: isMuted
                        ? glass.pillActiveBorder
                        : glass.cardBorder,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      isMuted ? 'volume-mute' : 'volume-medium-outline'
                    }
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={[styles.quickLabel, { color: colors.text }]}>
                    {isMuted ? 'Muted' : 'Mute'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={onTogglePin}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: isPinned
                        ? glass.pillActiveBg
                        : glass.pillBg,
                      borderColor: isPinned
                        ? glass.pillActiveBorder
                        : glass.cardBorder,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name={isPinned ? 'pin' : 'pin-outline'}
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={[styles.quickLabel, { color: colors.text }]}>
                    {isPinned ? 'Pinned' : 'Pin'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* About / Bio */}
            <View style={[glassCardStyle, styles.sectionCard]}>
              <Text
                style={[styles.sectionLabel, { color: colors.textSecondary }]}
              >
                About
              </Text>
              <Text style={[styles.bioText, { color: colors.text }]}>
                {peer.bio || 'Hey there! I am using Chime.'}
              </Text>
            </View>

            {/* Shared Media */}
            <View style={[glassCardStyle, styles.sectionCard]}>
              <View style={styles.mediaHeader}>
                <Text
                  style={[styles.sectionLabel, { color: colors.textSecondary }]}
                >
                  Media
                </Text>
                <Text
                  style={[styles.mediaCount, { color: colors.textSecondary }]}
                >
                  {sharedPhotos.length}
                </Text>
              </View>

              {sharedPhotos.length === 0 ? (
                <Text
                  style={[styles.emptyMedia, { color: colors.textMuted }]}
                >
                  No photos shared in this chat yet
                </Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.mediaStrip}
                >
                  {sharedPhotos.map((photoMsg) => (
                    <Pressable
                      key={photoMsg.id}
                      onPress={() => {
                        onClose();
                        onOpenMedia(photoMsg);
                      }}
                      style={({ pressed }) => [
                        styles.mediaThumbWrap,
                        { opacity: pressed ? 0.8 : 1 },
                      ]}
                    >
                      <Image
                        source={{ uri: photoMsg.imageUri }}
                        resizeMode="cover"
                        style={styles.mediaThumb}
                      />
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Chat Preferences */}
            <View style={glassCardStyle}>
              <View style={styles.toggleRow}>
                <View style={styles.rowLeft}>
                  <Ionicons
                    name="volume-mute-outline"
                    size={20}
                    color={colors.primary}
                  />
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    Mute notifications
                  </Text>
                </View>
                <Switch
                  value={isMuted}
                  onValueChange={onToggleMute}
                  trackColor={{ false: colors.border, true: colors.peachEnd }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View
                style={[styles.divider, { backgroundColor: colors.divider }]}
              />

              <Pressable
                onPress={onToggleArchive}
                style={({ pressed }) => [
                  styles.actionRow,
                  {
                    backgroundColor: pressed
                      ? colors.surfaceMuted
                      : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name="archive-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {isArchived ? 'Unarchive chat' : 'Archive chat'}
                </Text>
              </Pressable>
            </View>

            {/* Block & Delete */}
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Pressable
                onPress={onToggleBlock}
                style={({ pressed }) => [
                  styles.actionRow,
                  {
                    backgroundColor: pressed
                      ? colors.dangerSoft
                      : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name={isBlocked ? 'checkmark-circle-outline' : 'ban-outline'}
                  size={20}
                  color={isBlocked ? colors.primary : colors.danger}
                />
                <Text
                  style={[
                    styles.rowTitle,
                    { color: isBlocked ? colors.primary : colors.danger },
                  ]}
                >
                  {isBlocked
                    ? `Unblock ${peer.displayName}`
                    : `Block ${peer.displayName}`}
                </Text>
              </Pressable>

              <View
                style={[styles.divider, { backgroundColor: colors.divider }]}
              />

              {confirmDelete ? (
                <View style={styles.confirmBox}>
                  <Text
                    style={[styles.confirmText, { color: colors.textSecondary }]}
                  >
                    Delete this entire chat?
                  </Text>
                  <View style={styles.confirmBtns}>
                    <Pressable
                      onPress={() => {
                        setConfirmDelete(false);
                        onClose();
                        onDeleteChat();
                      }}
                      style={[
                        styles.confirmBtn,
                        { backgroundColor: colors.dangerSoft },
                      ]}
                    >
                      <Text
                        style={[styles.confirmBtnText, { color: colors.danger }]}
                      >
                        Confirm Delete
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setConfirmDelete(false)}
                      style={[
                        styles.confirmBtn,
                        { backgroundColor: colors.surfaceMuted },
                      ]}
                    >
                      <Text
                        style={[styles.confirmBtnText, { color: colors.text }]}
                      >
                        Cancel
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => setConfirmDelete(true)}
                  style={({ pressed }) => [
                    styles.actionRow,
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
                  <Text style={[styles.rowTitle, { color: colors.danger }]}>
                    Delete chat
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Lock This Chat */}
            <View style={glassCardStyle}>
              <Pressable
                onPress={() => {
                  if (isLocked) {
                    void onUnlockChat();
                  } else {
                    setLockPinOpen(true);
                  }
                }}
                style={({ pressed }) => [
                  styles.lockRow,
                  {
                    backgroundColor: pressed
                      ? glass.pillActiveBg
                      : 'transparent',
                  },
                ]}
              >
                <View
                  style={[
                    styles.lockIconCircle,
                    { backgroundColor: glass.pillActiveBg },
                  ]}
                >
                  <Ionicons
                    name={isLocked ? 'lock-open-outline' : 'lock-closed-outline'}
                    size={19}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.lockCopy}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    {isLocked ? 'Unlock this chat' : 'Lock this chat'}
                  </Text>
                  <Text
                    style={[styles.lockSub, { color: colors.textSecondary }]}
                  >
                    {isLocked
                      ? 'Move this chat back to your Home chats list'
                      : 'Hide this chat from Home behind a 4-digit PIN'}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>

      <ChatLockPinModal
        key={`lock-pin-${preview.conversation.id}-${lockPinOpen ? 'open' : 'closed'}`}
        visible={lockPinOpen}
        mode="lock"
        hasExistingPin={hasLockPin}
        targetName={peer.displayName}
        onClose={() => setLockPinOpen(false)}
        onSubmitPin={async (pin) => {
          await onLockChat(pin);
          onClose();
          onLocked?.();
        }}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 32,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  topSpacer: {
    width: 32,
  },
  scrollBody: {
    padding: spacing.md,
    gap: spacing.md,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroCard: {
    alignItems: 'center',
    padding: spacing.lg,
    gap: 4,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: spacing.sm,
  },
  username: {
    fontSize: 14,
    fontWeight: '700',
  },
  email: {
    fontSize: 13,
  },
  statusPill: {
    marginTop: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    width: '100%',
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionCard: {
    padding: spacing.lg,
    gap: 6,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  bioText: {
    fontSize: 14,
    lineHeight: 20,
  },
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mediaCount: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyMedia: {
    fontSize: 13,
    marginTop: 2,
  },
  mediaStrip: {
    gap: spacing.sm,
    paddingTop: 6,
  },
  mediaThumbWrap: {
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  mediaThumb: {
    width: 74,
    height: 74,
    borderRadius: radii.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
  },
  confirmBox: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '600',
  },
  confirmBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  confirmBtn: {
    flex: 1,
    height: 38,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  lockIconCircle: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockCopy: {
    flex: 1,
    gap: 2,
  },
  lockSub: {
    fontSize: 12,
    lineHeight: 16,
  },
});
