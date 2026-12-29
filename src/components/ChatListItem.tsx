import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { ConversationPreview } from '@/types/chat';
import { formatConversationTimestamp } from '@/utils/formatTime';

interface ChatListItemProps {
  item: ConversationPreview;
  currentUserId: string;
  isActive?: boolean;
  isTyping?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

export function ChatListItem({
  item,
  currentUserId,
  isActive = false,
  isTyping = false,
  onPress,
  onLongPress,
}: ChatListItemProps) {
  const { colors } = useTheme();
  const { conversation, peer } = item;
  const isMine = conversation.lastMessageSenderId === currentUserId;
  const hasUnread = conversation.unreadCount > 0;
  const isPinned = Boolean(conversation.isPinned);
  const isMuted = Boolean(conversation.isMuted);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: isActive
            ? colors.primarySoft
            : pressed
              ? colors.surfaceMuted
              : colors.surface,
          borderBottomColor: colors.divider,
        },
      ]}
    >
      <Avatar
        name={peer.displayName}
        color={peer.avatarColor}
        size={50}
        isOnline={peer.isOnline}
      />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.nameWrap}>
            <Text
              numberOfLines={1}
              style={[styles.name, { color: colors.text }]}
            >
              {peer.displayName}
            </Text>
            {isMuted && (
              <Ionicons
                name="volume-mute"
                size={14}
                color={colors.textMuted}
              />
            )}
          </View>
          <Text
            style={[
              styles.time,
              {
                color:
                  hasUnread && !isMuted ? colors.primary : colors.textMuted,
              },
            ]}
          >
            {formatConversationTimestamp(conversation.lastMessageAt)}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.previewWrap}>
            {isMine && !isTyping && (
              <Ionicons
                name="checkmark-done"
                size={15}
                color={colors.primary}
                style={styles.tickIcon}
              />
            )}
            <Text
              numberOfLines={1}
              style={[
                styles.preview,
                {
                  color: isTyping
                    ? colors.primary
                    : hasUnread
                      ? colors.text
                      : colors.textSecondary,
                  fontWeight: isTyping || hasUnread ? '600' : '400',
                },
              ]}
            >
              {isTyping
                ? 'typing...'
                : conversation.lastMessageText || `Say hello to @${peer.username}`}
            </Text>
          </View>

          <View style={styles.badgesRow}>
            {isPinned && (
              <Ionicons name="pin" size={14} color={colors.primary} />
            )}
            {hasUnread && (
              <View
                style={[
                  styles.unreadBadge,
                  {
                    backgroundColor: isMuted
                      ? colors.textMuted
                      : colors.unreadBadge,
                  },
                ]}
              >
                <Text
                  style={[styles.unreadText, { color: colors.unreadBadgeText }]}
                >
                  {conversation.unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  nameWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  time: {
    fontSize: 12,
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  previewWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tickIcon: {
    marginRight: 4,
  },
  preview: {
    flex: 1,
    fontSize: 14,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: radii.full,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
