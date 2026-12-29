import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { VoiceNotePlayer } from '@/components/VoiceNotePlayer';
import { radii, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { Message } from '@/types/chat';
import { formatMessageTime } from '@/utils/formatTime';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  senderLabel: string;
  currentUserId: string;
  readReceiptsEnabled?: boolean;
  onReact: (message: Message, emoji: string) => void;
  onOpenActions: (message: Message) => void;
  onOpenImage: (imageUri: string) => void;
}

interface GroupedReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export function MessageBubble({
  message,
  isMine,
  senderLabel,
  currentUserId,
  readReceiptsEnabled = true,
  onReact,
  onOpenActions,
  onOpenImage,
}: MessageBubbleProps) {
  const { colors } = useTheme();
  const timeText = formatMessageTime(message.createdAt);

  const groupedReactions = useMemo<GroupedReaction[]>(() => {
    const list = message.reactions ?? [];
    if (list.length === 0) return [];
    const map = new Map<string, GroupedReaction>();
    for (const item of list) {
      const existing = map.get(item.emoji);
      if (existing) {
        existing.count += 1;
        if (item.userId === currentUserId) existing.reactedByMe = true;
      } else {
        map.set(item.emoji, {
          emoji: item.emoji,
          count: 1,
          reactedByMe: item.userId === currentUserId,
        });
      }
    }
    return Array.from(map.values());
  }, [message.reactions, currentUserId]);

  const messageHeader = (
    <View style={styles.msgHeader}>
      <Text
        numberOfLines={1}
        style={[
          styles.senderLabel,
          { color: isMine ? 'rgba(255, 255, 255, 0.88)' : colors.primary },
        ]}
      >
        {senderLabel}
      </Text>
      <Pressable
        onPress={() => onOpenActions(message)}
        accessibilityRole="button"
        accessibilityLabel="Message options"
        hitSlop={8}
        style={({ pressed }) => [
          styles.downArrowBtn,
          {
            backgroundColor: isMine
              ? 'rgba(255, 255, 255, 0.16)'
              : colors.surfaceMuted,
            opacity: pressed ? 0.65 : 1,
          },
        ]}
      >
        <Ionicons
          name="chevron-down"
          size={13}
          color={isMine ? '#FFFFFF' : colors.textSecondary}
        />
      </Pressable>
    </View>
  );

  const quoteBlock = message.replyTo ? (
    <View
      style={[
        styles.quoteBox,
        isMine
          ? {
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderLeftColor: '#FFFFFF',
            }
          : {
              backgroundColor: colors.surfaceMuted,
              borderLeftColor: colors.primary,
            },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.quoteSender,
          { color: isMine ? '#FFFFFF' : colors.primary },
        ]}
      >
        {message.replyTo.senderName}
      </Text>
      <Text
        numberOfLines={2}
        style={[
          styles.quoteText,
          {
            color: isMine
              ? 'rgba(255, 255, 255, 0.9)'
              : colors.textSecondary,
          },
        ]}
      >
        {message.replyTo.text}
      </Text>
    </View>
  ) : null;

  const isDeleted = Boolean(message.isDeletedForEveryone);

  const mediaContent = isDeleted ? (
    <View style={styles.deletedRow}>
      <Ionicons
        name="ban-outline"
        size={14}
        color={isMine ? 'rgba(255, 255, 255, 0.8)' : colors.textMuted}
      />
      <Text
        style={[
          styles.deletedText,
          { color: isMine ? 'rgba(255, 255, 255, 0.88)' : colors.textMuted },
        ]}
      >
        {isMine ? 'You deleted this message' : 'This message was deleted'}
      </Text>
    </View>
  ) : (
    <>
      {message.imageUri && (
        <Pressable
          onPress={() => {
            if (message.imageUri) onOpenImage(message.imageUri);
          }}
          style={({ pressed }) => [
            styles.imageWrap,
            { opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Image
            source={{ uri: message.imageUri }}
            resizeMode="cover"
            style={styles.attachedImage}
          />
        </Pressable>
      )}

      {message.voiceNote && (
        <VoiceNotePlayer voiceNote={message.voiceNote} isMine={isMine} />
      )}

      {Boolean(message.text) && (
        <Text
          style={[
            styles.text,
            Boolean(message.imageUri) && styles.captionSpacing,
            { color: isMine ? colors.bubbleSentText : colors.bubbleReceivedText },
          ]}
        >
          {message.text}
        </Text>
      )}
    </>
  );

  const reactionsRow =
    groupedReactions.length > 0 ? (
      <View
        style={[
          styles.reactionsRow,
          isMine ? styles.reactionsMine : styles.reactionsPeer,
        ]}
      >
        {groupedReactions.map((item) => (
          <Pressable
            key={item.emoji}
            onPress={() => onReact(message, item.emoji)}
            style={({ pressed }) => [
              styles.reactionPill,
              {
                backgroundColor: item.reactedByMe
                  ? colors.primarySoft
                  : colors.surface,
                borderColor: item.reactedByMe ? colors.primary : colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={styles.reactionEmoji}>{item.emoji}</Text>
            {item.count > 1 && (
              <Text
                style={[
                  styles.reactionCount,
                  {
                    color: item.reactedByMe
                      ? colors.primary
                      : colors.textSecondary,
                  },
                ]}
              >
                {item.count}
              </Text>
            )}
          </Pressable>
        ))}
      </View>
    ) : null;

  return (
    <View
      style={[
        styles.rowOuter,
        isMine ? styles.rowMineOuter : styles.rowPeerOuter,
      ]}
    >
      <Pressable
        onLongPress={() => onOpenActions(message)}
        delayLongPress={280}
        style={styles.bubblePressable}
      >
        {isMine ? (
          <LinearGradient
            colors={[colors.bubbleSentStart, colors.bubbleSentEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, styles.bubbleMine]}
          >
            {messageHeader}
            {!isDeleted && quoteBlock}
            {mediaContent}
            <View style={styles.metaRow}>
              <Text style={[styles.time, { color: colors.bubbleSentMeta }]}>
                {timeText}
              </Text>
              {!isDeleted && (
                <Ionicons
                  name={
                    message.status === 'sent' ? 'checkmark' : 'checkmark-done'
                  }
                  size={14}
                  color={
                    readReceiptsEnabled && message.status === 'read'
                      ? '#FFF6D6'
                      : colors.bubbleSentMeta
                  }
                />
              )}
            </View>
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.bubble,
              styles.bubblePeer,
              {
                backgroundColor: colors.bubbleReceived,
                borderColor: colors.bubbleReceivedBorder,
              },
            ]}
          >
            {messageHeader}
            {!isDeleted && quoteBlock}
            {mediaContent}
            <View style={styles.metaRow}>
              <Text style={[styles.time, { color: colors.bubbleReceivedMeta }]}>
                {timeText}
              </Text>
            </View>
          </View>
        )}
      </Pressable>

      {reactionsRow}
    </View>
  );
}

const styles = StyleSheet.create({
  rowOuter: {
    paddingHorizontal: spacing.lg,
    marginVertical: 3,
  },
  rowMineOuter: {
    alignItems: 'flex-end',
  },
  rowPeerOuter: {
    alignItems: 'flex-start',
  },
  bubblePressable: {
    maxWidth: '82%',
    minWidth: 120,
  },
  bubble: {
    paddingHorizontal: 13,
    paddingTop: 8,
    paddingBottom: 7,
    borderRadius: radii.lg,
  },
  bubbleMine: {
    borderBottomRightRadius: 5,
  },
  bubblePeer: {
    borderBottomLeftRadius: 5,
    borderWidth: 1,
  },
  msgHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: 4,
  },
  senderLabel: {
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  downArrowBtn: {
    width: 20,
    height: 20,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteBox: {
    borderLeftWidth: 3,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    marginBottom: 6,
    gap: 1,
  },
  quoteSender: {
    fontSize: 11,
    fontWeight: '700',
  },
  quoteText: {
    fontSize: 12,
    lineHeight: 16,
  },
  imageWrap: {
    borderRadius: radii.md,
    overflow: 'hidden',
    marginTop: 2,
  },
  attachedImage: {
    width: 230,
    height: 175,
    borderRadius: radii.md,
  },
  captionSpacing: {
    marginTop: 6,
  },
  deletedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  deletedText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  text: {
    fontSize: 15,
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  time: {
    fontSize: 11,
    fontWeight: '500',
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 3,
  },
  reactionsMine: {
    justifyContent: 'flex-end',
  },
  reactionsPeer: {
    justifyContent: 'flex-start',
  },
  reactionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  reactionEmoji: {
    fontSize: 13,
  },
  reactionCount: {
    fontSize: 11,
    fontWeight: '700',
  },
});
