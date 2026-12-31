import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { type ComponentRef, useMemo, useRef } from 'react';
import {
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Avatar } from '@/components/Avatar';
import { ImageOverlayLayer } from '@/components/ImageOverlayLayer';
import { VoiceNotePlayer } from '@/components/VoiceNotePlayer';
import {
  getGlassTokens,
  glassShadow,
  glassWebSubtleBlur,
  radii,
  spacing,
} from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { Message } from '@/types/chat';
import { formatMessageTime } from '@/utils/formatTime';

export interface MessageAnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  senderLabel: string;
  currentUserId: string;
  readReceiptsEnabled?: boolean;
  onReact: (message: Message, emoji: string) => void;
  onOpenActions: (message: Message, anchor?: MessageAnchorRect) => void;
  onOpenImage: (message: Message) => void;
}

interface GroupedReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'File';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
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
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const bubbleWrapRef = useRef<ComponentRef<typeof View>>(null);
  const timeText = formatMessageTime(message.createdAt);

  const triggerActions = () => {
    if (bubbleWrapRef.current?.measureInWindow) {
      bubbleWrapRef.current.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          onOpenActions(message, { x, y, width, height });
        } else {
          onOpenActions(message);
        }
      });
    } else {
      onOpenActions(message);
    }
  };
  const isDeleted = Boolean(message.isDeletedForEveryone);
  const isViewOnce = Boolean(message.isViewOnce) && !isDeleted;
  const hasPhoto = Boolean(message.imageUri) && !isDeleted && !isViewOnce;
  const hasCaption = Boolean(message.text?.trim());
  const hasQuote = Boolean(message.replyTo) && !isDeleted;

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
        onPress={triggerActions}
        accessibilityRole="button"
        accessibilityLabel="Message options"
        hitSlop={8}
        style={({ pressed }) => [
          styles.downArrowBtn,
          {
            backgroundColor: isMine
              ? 'rgba(255, 255, 255, 0.16)'
              : glass.pillBg,
            opacity: pressed ? 0.65 : 1,
          },
        ]}
      >
        <Ionicons
          name="chevron-down"
          size={11}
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
              backgroundColor: glass.inputBg,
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
              glassWebSubtleBlur,
              {
                backgroundColor: item.reactedByMe
                  ? glass.pillActiveBg
                  : glass.cardBg,
                borderColor: item.reactedByMe
                  ? glass.pillActiveBorder
                  : glass.cardBorder,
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

  const renderStatusTicks = (overlay = false) =>
    !isDeleted && isMine ? (
      <Ionicons
        name={message.status === 'sent' ? 'checkmark' : 'checkmark-done'}
        size={14}
        color={
          readReceiptsEnabled && message.status === 'read'
            ? '#FFF6D6'
            : overlay
              ? 'rgba(255, 255, 255, 0.9)'
              : colors.bubbleSentMeta
        }
      />
    ) : null;

  const renderForwardedTag = () =>
    Boolean(message.isForwarded) && !isDeleted ? (
      <View style={styles.forwardedRow}>
        <Ionicons
          name="arrow-redo-outline"
          size={11}
          color={
            isMine ? 'rgba(255, 255, 255, 0.85)' : colors.bubbleReceivedMeta
          }
        />
        <Text
          style={[
            styles.forwardedText,
            {
              color: isMine
                ? 'rgba(255, 255, 255, 0.85)'
                : colors.bubbleReceivedMeta,
            },
          ]}
        >
          Forwarded
        </Text>
      </View>
    ) : null;

  const renderPhotoBubble = () => {
    const showOverlayTime = !hasCaption;
    const isForwardedPhoto = Boolean(message.isForwarded);

    const photoBody = (
      <View style={styles.photoCard}>
        {(hasQuote || isForwardedPhoto) && (
          <View style={styles.photoHeaderStrip}>
            {renderForwardedTag()}
            {hasQuote && quoteBlock}
          </View>
        )}

        <View style={styles.photoWrap}>
          <Pressable
            onPress={() => onOpenImage(message)}
            style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}
          >
            <Image
              source={{ uri: message.imageUri }}
              resizeMode="cover"
              style={styles.flushImage}
            />
            {message.imageEdits && (
              <ImageOverlayLayer
                edits={message.imageEdits}
                width={256}
                height={196}
              />
            )}
          </Pressable>

          {message.isHD && (
            <View style={styles.hdPhotoBadge}>
              <Text style={styles.hdPhotoBadgeText}>HD</Text>
            </View>
          )}

          <Pressable
            onPress={() => onOpenActions(message)}
            accessibilityRole="button"
            accessibilityLabel="Message options"
            hitSlop={8}
            style={({ pressed }) => [
              styles.photoOverlayMenuBtn,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
          </Pressable>

          {showOverlayTime && (
            <View style={styles.photoOverlayMeta}>
              {Boolean(message.isStarred) && (
                <Ionicons name="star" size={10} color="#FFFFFF" />
              )}
              <Text style={styles.photoOverlayTime}>{timeText}</Text>
              {renderStatusTicks(true)}
            </View>
          )}
        </View>

        {hasCaption && (
          <View style={styles.photoCaptionStrip}>
            <Text
              style={[
                styles.text,
                {
                  color: isMine
                    ? colors.bubbleSentText
                    : colors.bubbleReceivedText,
                },
              ]}
            >
              {message.text}
            </Text>
            <View style={styles.metaRow}>
              {Boolean(message.isEdited) && (
                <Text
                  style={[
                    styles.editedLabel,
                    {
                      color: isMine
                        ? colors.bubbleSentMeta
                        : colors.bubbleReceivedMeta,
                    },
                  ]}
                >
                  (edited)
                </Text>
              )}
              {Boolean(message.isStarred) && (
                <Ionicons
                  name="star"
                  size={10}
                  color={
                    isMine ? colors.bubbleSentMeta : colors.bubbleReceivedMeta
                  }
                />
              )}
              <Text
                style={[
                  styles.time,
                  {
                    color: isMine
                      ? colors.bubbleSentMeta
                      : colors.bubbleReceivedMeta,
                  },
                ]}
              >
                {timeText}
              </Text>
              {renderStatusTicks(false)}
            </View>
          </View>
        )}
      </View>
    );

    if (!hasCaption && !hasQuote && !isForwardedPhoto) {
      return (
        <View
          style={[
            styles.photoOnlyShell,
            isMine ? styles.bubbleMine : styles.bubblePeerCorners,
          ]}
        >
          {photoBody}
        </View>
      );
    }

    if (isMine) {
      return (
        <LinearGradient
          colors={[colors.bubbleSentStart, colors.bubbleSentEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.photoBubbleShell, styles.bubbleMine, glassShadow]}
        >
          {photoBody}
        </LinearGradient>
      );
    }

    return (
      <View
        style={[
          styles.photoBubbleShell,
          styles.bubblePeerCorners,
          styles.photoBubblePeerBorder,
          glassShadow,
          glassWebSubtleBlur,
          {
            backgroundColor: glass.bubbleReceivedBg,
            borderColor: glass.bubbleReceivedBorder,
          },
        ]}
      >
        {photoBody}
      </View>
    );
  };

  const standardContent = isDeleted ? (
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
  ) : isViewOnce ? (
    <Pressable
      onPress={() => {
        if (!message.viewOnceOpened && message.imageUri) {
          onOpenImage(message);
        }
      }}
      disabled={Boolean(message.viewOnceOpened) || !message.imageUri}
      style={({ pressed }) => [
        styles.viewOnceRow,
        { opacity: pressed ? 0.75 : 1 },
      ]}
    >
      <View
        style={[
          styles.viewOnceIcon,
          {
            borderColor: message.viewOnceOpened
              ? isMine
                ? 'rgba(255,255,255,0.45)'
                : colors.textMuted
              : isMine
                ? '#FFFFFF'
                : colors.primary,
          },
        ]}
      >
        <Text
          style={[
            styles.viewOnceIconDigit,
            {
              color: message.viewOnceOpened
                ? isMine
                  ? 'rgba(255,255,255,0.65)'
                  : colors.textMuted
                : isMine
                  ? '#FFFFFF'
                  : colors.primary,
            },
          ]}
        >
          1
        </Text>
      </View>
      <View style={styles.viewOnceTextWrap}>
        <Text
          style={[
            styles.viewOnceLabel,
            message.viewOnceOpened && styles.viewOnceOpenedLabel,
            {
              color: message.viewOnceOpened
                ? isMine
                  ? 'rgba(255,255,255,0.75)'
                  : colors.textMuted
                : isMine
                  ? '#FFFFFF'
                  : colors.text,
            },
          ]}
        >
          {message.viewOnceOpened ? 'Opened' : 'Photo'}
        </Text>
        {!message.viewOnceOpened && (
          <Text
            style={[
              styles.viewOnceSub,
              {
                color: isMine
                  ? 'rgba(255,255,255,0.82)'
                  : colors.textSecondary,
              },
            ]}
          >
            {message.isHD ? 'Tap to view once • HD' : 'Tap to view once'}
          </Text>
        )}
      </View>
    </Pressable>
  ) : (
    <>
      {message.voiceNote && (
        <VoiceNotePlayer voiceNote={message.voiceNote} isMine={isMine} />
      )}
      {message.location && (
        <Pressable
          onPress={() => {
            const url = `https://maps.google.com/?q=${message.location?.latitude},${message.location?.longitude}`;
            void Linking.openURL(url);
          }}
          style={({ pressed }) => [
            styles.attachmentCard,
            {
              backgroundColor: isMine
                ? 'rgba(255, 255, 255, 0.16)'
                : glass.inputBg,
              borderColor: isMine
                ? 'rgba(255, 255, 255, 0.25)'
                : glass.cardBorder,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.attachmentBadge,
              {
                backgroundColor: isMine
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(39, 174, 96, 0.18)',
              },
            ]}
          >
            <Ionicons
              name="location"
              size={18}
              color={isMine ? '#FFFFFF' : '#27AE60'}
            />
          </View>
          <View style={styles.attachmentText}>
            <Text
              numberOfLines={1}
              style={[
                styles.attachmentTitle,
                { color: isMine ? '#FFFFFF' : colors.text },
              ]}
            >
              {message.location.name}
            </Text>
            <Text
              numberOfLines={2}
              style={[
                styles.attachmentSub,
                {
                  color: isMine
                    ? 'rgba(255, 255, 255, 0.85)'
                    : colors.textSecondary,
                },
              ]}
            >
              {message.location.address}
            </Text>
          </View>
          <Ionicons
            name="open-outline"
            size={15}
            color={isMine ? 'rgba(255, 255, 255, 0.85)' : colors.textMuted}
          />
        </Pressable>
      )}
      {message.contact && (
        <View
          style={[
            styles.attachmentCard,
            {
              backgroundColor: isMine
                ? 'rgba(255, 255, 255, 0.16)'
                : glass.inputBg,
              borderColor: isMine
                ? 'rgba(255, 255, 255, 0.25)'
                : glass.cardBorder,
            },
          ]}
        >
          <Avatar
            name={message.contact.displayName}
            color={message.contact.avatarColor}
            size={36}
          />
          <View style={styles.attachmentText}>
            <Text
              numberOfLines={1}
              style={[
                styles.attachmentTitle,
                { color: isMine ? '#FFFFFF' : colors.text },
              ]}
            >
              {message.contact.displayName}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.attachmentSub,
                {
                  color: isMine
                    ? 'rgba(255, 255, 255, 0.85)'
                    : colors.textSecondary,
                },
              ]}
            >
              @{message.contact.username}
              {message.contact.email ? ` • ${message.contact.email}` : ''}
            </Text>
          </View>
        </View>
      )}
      {message.document && (
        <Pressable
          onPress={() => {
            if (message.document?.uri) {
              void Linking.openURL(message.document.uri);
            }
          }}
          style={({ pressed }) => [
            styles.attachmentCard,
            {
              backgroundColor: isMine
                ? 'rgba(255, 255, 255, 0.16)'
                : glass.inputBg,
              borderColor: isMine
                ? 'rgba(255, 255, 255, 0.25)'
                : glass.cardBorder,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.attachmentBadge,
              {
                backgroundColor: isMine
                  ? 'rgba(255, 255, 255, 0.22)'
                  : 'rgba(124, 92, 250, 0.18)',
              },
            ]}
          >
            <Ionicons
              name="document-text"
              size={18}
              color={isMine ? '#FFFFFF' : '#7C5CFA'}
            />
          </View>
          <View style={styles.attachmentText}>
            <Text
              numberOfLines={1}
              style={[
                styles.attachmentTitle,
                { color: isMine ? '#FFFFFF' : colors.text },
              ]}
            >
              {message.document.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.attachmentSub,
                {
                  color: isMine
                    ? 'rgba(255, 255, 255, 0.85)'
                    : colors.textSecondary,
                },
              ]}
            >
              {formatFileSize(message.document.sizeBytes)}
            </Text>
          </View>
          <Ionicons
            name="download-outline"
            size={16}
            color={isMine ? 'rgba(255, 255, 255, 0.85)' : colors.textMuted}
          />
        </Pressable>
      )}
      {hasCaption && (
        <Text
          style={[
            styles.text,
            { color: isMine ? colors.bubbleSentText : colors.bubbleReceivedText },
          ]}
        >
          {message.text}
        </Text>
      )}
    </>
  );

  return (
    <View
      style={[
        styles.rowOuter,
        isMine ? styles.rowMineOuter : styles.rowPeerOuter,
      ]}
    >
      <View
        ref={bubbleWrapRef}
        collapsable={false}
        style={styles.bubblePressable}
      >
        <Pressable
          onLongPress={triggerActions}
          delayLongPress={280}
        >
        {hasPhoto ? (
          renderPhotoBubble()
        ) : isMine ? (
          <LinearGradient
            colors={[colors.bubbleSentStart, colors.bubbleSentEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, styles.bubbleMine, glassShadow]}
          >
            {messageHeader}
            {renderForwardedTag()}
            {!isDeleted && quoteBlock}
            {standardContent}
            <View style={styles.metaRow}>
              {!isDeleted && Boolean(message.isEdited) && (
                <Text
                  style={[styles.editedLabel, { color: colors.bubbleSentMeta }]}
                >
                  (edited)
                </Text>
              )}
              {!isDeleted && Boolean(message.isStarred) && (
                <Ionicons name="star" size={10} color={colors.bubbleSentMeta} />
              )}
              <Text style={[styles.time, { color: colors.bubbleSentMeta }]}>
                {timeText}
              </Text>
              {renderStatusTicks(false)}
            </View>
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.bubble,
              styles.bubblePeer,
              glassShadow,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.bubbleReceivedBg,
                borderColor: glass.bubbleReceivedBorder,
              },
            ]}
          >
            {messageHeader}
            {renderForwardedTag()}
            {!isDeleted && quoteBlock}
            {standardContent}
            <View style={styles.metaRow}>
              {!isDeleted && Boolean(message.isEdited) && (
                <Text
                  style={[
                    styles.editedLabel,
                    { color: colors.bubbleReceivedMeta },
                  ]}
                >
                  (edited)
                </Text>
              )}
              {!isDeleted && Boolean(message.isStarred) && (
                <Ionicons
                  name="star"
                  size={10}
                  color={colors.bubbleReceivedMeta}
                />
              )}
              <Text style={[styles.time, { color: colors.bubbleReceivedMeta }]}>
                {timeText}
              </Text>
            </View>
          </View>
        )}
        </Pressable>
      </View>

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
    minWidth: 92,
  },
  bubble: {
    paddingHorizontal: 11,
    paddingTop: 6,
    paddingBottom: 6,
    borderRadius: radii.lg,
  },
  bubbleMine: {
    borderBottomRightRadius: 5,
  },
  bubblePeer: {
    borderBottomLeftRadius: 5,
    borderWidth: 1,
  },
  bubblePeerCorners: {
    borderBottomLeftRadius: 5,
  },
  photoOnlyShell: {
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  photoBubbleShell: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    width: 256,
  },
  photoBubblePeerBorder: {
    borderWidth: 1,
  },
  photoCard: {
    width: 256,
  },
  photoHeaderStrip: {
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  photoWrap: {
    position: 'relative',
  },
  flushImage: {
    width: 256,
    height: 196,
  },
  photoOverlayMenuBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: radii.full,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOverlayMeta: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
  },
  hdPhotoBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
  },
  hdPhotoBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  viewOnceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 2,
    minWidth: 145,
  },
  viewOnceIcon: {
    width: 26,
    height: 26,
    borderRadius: radii.full,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewOnceIconDigit: {
    fontSize: 12,
    fontWeight: '800',
  },
  viewOnceTextWrap: {
    gap: 1,
  },
  viewOnceLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  viewOnceOpenedLabel: {
    fontStyle: 'italic',
    fontWeight: '500',
  },
  viewOnceSub: {
    fontSize: 11,
  },
  photoOverlayTime: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  photoCaptionStrip: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 7,
  },
  msgHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: 2,
  },
  senderLabel: {
    fontSize: 10,
    fontWeight: '600',
    flexShrink: 1,
  },
  downArrowBtn: {
    width: 17,
    height: 17,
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
  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    minWidth: 205,
    marginBottom: 2,
  },
  attachmentBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentText: {
    flex: 1,
    gap: 1,
  },
  attachmentTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  attachmentSub: {
    fontSize: 11,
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
  editedLabel: {
    fontSize: 10,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  forwardedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  forwardedText: {
    fontSize: 10,
    fontStyle: 'italic',
    fontWeight: '600',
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
