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
}

export function ChatListItem({
  item,
  currentUserId,
  isActive = false,
  isTyping = false,
  onPress,
}: ChatListItemProps) {
  const { colors } = useTheme();
  const { conversation, peer } = item;
  const isMine = conversation.lastMessageSenderId === currentUserId;
  const hasUnread = conversation.unreadCount > 0;

  return (
    <Pressable
      onPress={onPress}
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
          <Text
            numberOfLines={1}
            style={[styles.name, { color: colors.text }]}
          >
            {peer.displayName}
          </Text>
          <Text
            style={[
              styles.time,
              { color: hasUnread ? colors.primary : colors.textMuted },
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

          {hasUnread && (
            <View
              style={[
                styles.unreadBadge,
                { backgroundColor: colors.unreadBadge },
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
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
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
