import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import React, { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputKeyPressEvent,
} from 'react-native';

import { Avatar } from '@/components/Avatar';
import { MessageActionsModal } from '@/components/MessageActionsModal';
import { MessageBubble } from '@/components/MessageBubble';
import { ThemeToggle } from '@/components/ThemeToggle';
import { radii, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import type {
  ConversationPreview,
  Message,
  MessageReplyRef,
} from '@/types/chat';

interface ChatThreadProps {
  preview: ConversationPreview;
  showBackButton?: boolean;
  onBack?: () => void;
}

export function ChatThread({
  preview,
  showBackButton = false,
  onBack,
}: ChatThreadProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const {
    messagesByConversation,
    typingConversationIds,
    loadMessages,
    markConversationRead,
    sendMessage,
    toggleReaction,
    deleteMessage,
  } = useChat();

  const [draft, setDraft] = useState('');
  const [replyingTo, setReplyingTo] = useState<MessageReplyRef | null>(null);
  const [actionMessage, setActionMessage] = useState<Message | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const listRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const conversationId = preview.conversation.id;
  const messages = messagesByConversation[conversationId] ?? [];
  const isTyping = Boolean(typingConversationIds[conversationId]);

  useEffect(() => {
    loadMessages(conversationId);
    markConversationRead(conversationId);
  }, [conversationId, loadMessages, markConversationRead]);

  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [messages.length, isTyping]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const resolveSenderName = (senderId: string) =>
    senderId === user?.id ? 'You' : preview.peer.displayName;

  const handleSend = async () => {
    const textToSend = draft.trim();
    if (!textToSend) return;
    const replyRef = replyingTo ?? undefined;
    setDraft('');
    setReplyingTo(null);
    await sendMessage(conversationId, textToSend, replyRef);
  };

  const handleReply = (message: Message) => {
    setReplyingTo({
      messageId: message.id,
      senderId: message.senderId,
      senderName: resolveSenderName(message.senderId),
      text: message.text,
    });
    inputRef.current?.focus();
  };

  const handleReact = (message: Message, emoji: string) => {
    void toggleReaction(conversationId, message.id, emoji);
  };

  const handleCopy = async (message: Message) => {
    await Clipboard.setStringAsync(message.text);
    setCopiedNotice(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedNotice(false);
    }, 1600);
  };

  const handleDelete = (message: Message) => {
    if (replyingTo?.messageId === message.id) {
      setReplyingTo(null);
    }
    void deleteMessage(conversationId, message.id);
  };

  const handleWebKeyPress = (e: TextInputKeyPressEvent) => {
    if (Platform.OS !== 'web') return;
    const nativeEvent = e.nativeEvent as TextInputKeyPressEvent['nativeEvent'] & {
      shiftKey?: boolean;
    };
    if (nativeEvent.key === 'Enter' && !nativeEvent.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const statusText = isTyping
    ? 'typing...'
    : preview.peer.isOnline
      ? `@${preview.peer.username} • online`
      : `@${preview.peer.username} • last seen ${preview.peer.lastSeen ?? 'recently'}`;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.chatCanvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
    >
      {/* Chat Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          {showBackButton && (
            <Pressable
              onPress={onBack}
              hitSlop={10}
              style={({ pressed }) => [
                styles.backBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Ionicons name="chevron-back" size={24} color={colors.text} />
            </Pressable>
          )}
          <Avatar
            name={preview.peer.displayName}
            color={preview.peer.avatarColor}
            size={42}
            isOnline={preview.peer.isOnline}
          />
          <View style={styles.peerInfo}>
            <Text
              numberOfLines={1}
              style={[styles.peerName, { color: colors.text }]}
            >
              {preview.peer.displayName}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.peerStatus,
                { color: isTyping ? colors.primary : colors.textSecondary },
              ]}
            >
              {statusText}
            </Text>
          </View>
        </View>

        {copiedNotice && (
          <View
            style={[
              styles.copiedPill,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="checkmark" size={14} color={colors.primary} />
            <Text style={[styles.copiedText, { color: colors.primary }]}>
              Copied
            </Text>
          </View>
        )}

        {showBackButton && <ThemeToggle compact />}
      </View>

      {/* Messages List */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            isMine={item.senderId === user?.id}
            senderLabel={
              item.senderId === user?.id
                ? 'You'
                : preview.peer.displayName.split(' ')[0]
            }
            currentUserId={user?.id ?? ''}
            readReceiptsEnabled={user?.privacy?.readReceipts ?? true}
            onReact={handleReact}
            onOpenActions={setActionMessage}
          />
        )}
        contentContainerStyle={styles.messagesContent}
        ListEmptyComponent={
          <View style={styles.emptyThread}>
            <View
              style={[
                styles.emptyBadge,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="chatbubbles-outline"
                size={28}
                color={colors.primary}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Start chatting with {preview.peer.displayName}
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                Send a message below — {preview.peer.displayName.split(' ')[0]}{' '}
                will reply right away in Phase 1 mock mode.
              </Text>
            </View>
          </View>
        }
        ListFooterComponent={
          isTyping ? (
            <View style={styles.typingRow}>
              <View
                style={[
                  styles.typingPill,
                  {
                    backgroundColor: colors.bubbleReceived,
                    borderColor: colors.bubbleReceivedBorder,
                  },
                ]}
              >
                <Text style={[styles.typingDots, { color: colors.primary }]}>
                  {preview.peer.displayName.split(' ')[0]} is typing...
                </Text>
              </View>
            </View>
          ) : undefined
        }
      />

      {/* Reply / Quote Banner */}
      {replyingTo && (
        <View
          style={[
            styles.replyBar,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.replyAccent,
              { backgroundColor: colors.primary },
            ]}
          />
          <View style={styles.replyBody}>
            <Text style={[styles.replyTitle, { color: colors.primary }]}>
              Replying to {replyingTo.senderName}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.replySnippet, { color: colors.textSecondary }]}
            >
              {replyingTo.text}
            </Text>
          </View>
          <Pressable
            onPress={() => setReplyingTo(null)}
            hitSlop={10}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* Composer */}
      <View
        style={[
          styles.composerWrap,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.inputShell,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
            },
          ]}
        >
          <TextInput
            ref={inputRef}
            value={draft}
            onChangeText={setDraft}
            onKeyPress={handleWebKeyPress}
            placeholder={`Message ${preview.peer.displayName.split(' ')[0]}...`}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={1000}
            style={[styles.input, { color: colors.text }]}
          />
        </View>

        <Pressable
          onPress={() => void handleSend()}
          disabled={!draft.trim()}
          accessibilityRole="button"
          accessibilityLabel="Send message"
          style={({ pressed }) => [
            styles.sendWrap,
            { opacity: !draft.trim() ? 0.45 : pressed ? 0.85 : 1 },
          ]}
        >
          <LinearGradient
            colors={[colors.peachStart, colors.peachEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.sendButton}
          >
            <Ionicons name="send" size={18} color="#FFFFFF" />
          </LinearGradient>
        </Pressable>
      </View>

      {/* Mobile Long-Press / More Actions Modal */}
      <MessageActionsModal
        message={actionMessage}
        currentUserId={user?.id ?? ''}
        senderName={
          actionMessage ? resolveSenderName(actionMessage.senderId) : ''
        }
        onClose={() => setActionMessage(null)}
        onReact={(emoji) => {
          if (actionMessage) handleReact(actionMessage, emoji);
        }}
        onReply={() => {
          if (actionMessage) handleReply(actionMessage);
        }}
        onCopy={() => {
          if (actionMessage) void handleCopy(actionMessage);
        }}
        onDelete={() => {
          if (actionMessage) handleDelete(actionMessage);
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.md,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  backBtn: {
    paddingRight: 2,
  },
  peerInfo: {
    flex: 1,
    gap: 2,
  },
  peerName: {
    fontSize: 16,
    fontWeight: '700',
  },
  peerStatus: {
    fontSize: 12,
    fontWeight: '500',
  },
  copiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  copiedText: {
    fontSize: 12,
    fontWeight: '700',
  },
  messagesContent: {
    paddingVertical: spacing.md,
    flexGrow: 1,
  },
  emptyThread: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyBadge: {
    maxWidth: 320,
    padding: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  typingRow: {
    paddingHorizontal: spacing.lg,
    paddingTop: 6,
    paddingBottom: 2,
    alignItems: 'flex-start',
  },
  typingPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  typingDots: {
    fontSize: 12,
    fontWeight: '600',
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: spacing.md,
  },
  replyAccent: {
    width: 3,
    height: 32,
    borderRadius: radii.full,
  },
  replyBody: {
    flex: 1,
    gap: 2,
  },
  replyTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  replySnippet: {
    fontSize: 13,
  },
  composerWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  inputShell: {
    flex: 1,
    borderRadius: radii.xl,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    minHeight: 44,
    maxHeight: 120,
    justifyContent: 'center',
  },
  input: {
    fontSize: 15,
    lineHeight: 20,
    maxHeight: 100,
    outlineStyle: 'none',
  } as object,
  sendWrap: {
    marginBottom: 1,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
