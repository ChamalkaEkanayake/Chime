import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, {
  type ComponentRef,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputKeyPressEvent,
} from 'react-native';

import { AttachmentModal } from '@/components/AttachmentModal';
import { Avatar } from '@/components/Avatar';
import { ChatWallpaper } from '@/components/ChatWallpaper';
import { ContactInfoModal } from '@/components/ContactInfoModal';
import { ForwardMessageModal } from '@/components/ForwardMessageModal';
import {
  ImageEditorModal,
  type EditedPhotoPayload,
  type SelectedPhotoDraft,
} from '@/components/ImageEditorModal';
import { ImageOverlayLayer } from '@/components/ImageOverlayLayer';
import { MessageActionsModal } from '@/components/MessageActionsModal';
import {
  MessageBubble,
  type MessageAnchorRect,
} from '@/components/MessageBubble';
import { WebCameraModal } from '@/components/WebCameraModal';
import {
  getGlassTokens,
  glassShadow,
  glassWebBlur,
  glassWebModalBackdropBlur,
  glassWebSubtleBlur,
  radii,
  spacing,
} from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { getMessagePreviewText } from '@/services/mockChatService';
import type {
  ConversationPreview,
  DeleteMessageMode,
  LocationData,
  Message,
  MessageReplyRef,
  SharedContactData,
} from '@/types/chat';
import {
  formatDurationSeconds,
  formatMessageDatePill,
  getMessageDateKey,
} from '@/utils/formatTime';

const WAVEFORM_BAR_COUNT = 22;

function buildWaveform(samples: number[]): number[] {
  if (samples.length === 0) {
    return Array.from({ length: WAVEFORM_BAR_COUNT }, (_, idx) =>
      0.35 + ((idx * 3) % 6) * 0.1
    );
  }
  return Array.from({ length: WAVEFORM_BAR_COUNT }, (_, idx) => {
    const sample = samples[idx % samples.length];
    return Math.max(0.22, Math.min(1, sample));
  });
}

interface ChatThreadProps {
  preview: ConversationPreview;
  showBackButton?: boolean;
  onBack?: () => void;
  onChatLocked?: (conversationId: string) => void;
}

export function ChatThread({
  preview,
  showBackButton = false,
  onBack,
  onChatLocked,
}: ChatThreadProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const { user } = useAuth();
  const {
    conversations,
    directoryUsers,
    messagesByConversation,
    typingConversationIds,
    blockedUserIds,
    hasChatLockPin,
    loadMessages,
    markConversationRead,
    sendMessage,
    editMessage,
    forwardMessage,
    toggleReaction,
    toggleStarMessage,
    deleteMessage,
    markViewOnceOpened,
    togglePinConversation,
    toggleMuteConversation,
    toggleArchiveConversation,
    lockConversation,
    unlockConversation,
    deleteConversation,
    blockUser,
    unblockUser,
  } = useChat();

  const [draft, setDraft] = useState('');
  const [photoDraft, setPhotoDraft] = useState<SelectedPhotoDraft | null>(null);
  const [replyingTo, setReplyingTo] = useState<MessageReplyRef | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(
    null
  );
  const [actionMessage, setActionMessage] = useState<Message | null>(null);
  const [actionAnchor, setActionAnchor] = useState<MessageAnchorRect | null>(
    null
  );
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [webCameraOpen, setWebCameraOpen] = useState(false);
  const [contactInfoOpen, setContactInfoOpen] = useState(false);
  const [lightboxMessage, setLightboxMessage] = useState<Message | null>(null);
  const [lightboxSize, setLightboxSize] = useState({ width: 320, height: 320 });
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [scrollAnchorCount, setScrollAnchorCount] = useState<number | null>(
    null
  );

  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordSamples, setRecordSamples] = useState<number[]>([]);

  const listRef = useRef<FlatList<Message>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldAutoScrollRef = useRef(true);
  const initialScrollSettledRef = useRef(false);

  const conversationId = preview.conversation.id;
  const messages = messagesByConversation[conversationId] ?? [];
  const isTyping = Boolean(typingConversationIds[conversationId]);
  const isBlocked = blockedUserIds.includes(preview.peer.id);
  const isScrolledUp = scrollAnchorCount !== null;
  const unreadBelowCount =
    scrollAnchorCount !== null
      ? messages
          .slice(scrollAnchorCount)
          .filter((m) => m.senderId !== user?.id).length
      : 0;

  useEffect(() => {
    loadMessages(conversationId);
    markConversationRead(conversationId);
  }, [conversationId, loadMessages, markConversationRead]);

  useEffect(() => {
    if (messages.length > 0 && shouldAutoScrollRef.current) {
      const animated = initialScrollSettledRef.current;
      const timer = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated });
        initialScrollSettledRef.current = true;
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [messages.length, isTyping]);

  useEffect(() => {
    if (!isRecordingVoice) return;
    let tickCount = 0;
    const interval = setInterval(() => {
      tickCount += 1;
      if (tickCount % 5 === 0) {
        setRecordSeconds((prev) => prev + 1);
      }
      setRecordSamples((prev) => {
        const nextLevel = Number((0.28 + Math.random() * 0.72).toFixed(2));
        return [...prev.slice(-(WAVEFORM_BAR_COUNT - 1)), nextLevel];
      });
    }, 200);
    return () => clearInterval(interval);
  }, [isRecordingVoice]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const resolveSenderName = (senderId: string, fallbackName?: string) =>
    senderId === user?.id ? 'You' : fallbackName ?? preview.peer.displayName;

  const canSendText = Boolean(draft.trim());

  const scrollToBottom = () => {
    shouldAutoScrollRef.current = true;
    setScrollAnchorCount(null);
    listRef.current?.scrollToEnd({ animated: true });
  };

  const showStatusNotice = (label: string) => {
    setStatusNotice(label);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setStatusNotice(null);
    }, 1800);
  };

  const handleSendText = async () => {
    const textToSend = draft.trim();
    if (!textToSend) return;

    if (editingMessage) {
      const targetId = editingMessage.id;
      setEditingMessage(null);
      setDraft('');
      await editMessage(conversationId, targetId, textToSend);
      showStatusNotice('Edited');
      return;
    }

    const replyRef = replyingTo ?? undefined;
    shouldAutoScrollRef.current = true;
    setScrollAnchorCount(null);
    setDraft('');
    setReplyingTo(null);

    await sendMessage(conversationId, {
      text: textToSend,
      replyTo: replyRef,
    });
  };

  const handlePickImage = async () => {
    if (Platform.OS !== 'web') {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Please allow photo library access to send photos in Chime.'
        );
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });

    const asset = result.assets?.[0];
    if (!result.canceled && asset?.uri) {
      setPhotoDraft({
        uri: asset.uri,
        width: asset.width || 1200,
        height: asset.height || 900,
      });
    }
  };

  const handleOpenCamera = async () => {
    if (Platform.OS === 'web') {
      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === 'function'
      ) {
        setWebCameraOpen(true);
        return;
      }
      const webFallback = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      const fallbackAsset = webFallback.assets?.[0];
      if (!webFallback.canceled && fallbackAsset?.uri) {
        setPhotoDraft({
          uri: fallbackAsset.uri,
          width: fallbackAsset.width || 1200,
          height: fallbackAsset.height || 900,
        });
      }
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Camera permission required',
        'Please allow camera access to take photos in Chime.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });

    const asset = result.assets?.[0];
    if (!result.canceled && asset?.uri) {
      setPhotoDraft({
        uri: asset.uri,
        width: asset.width || 1200,
        height: asset.height || 900,
      });
    }
  };

  const handleSendEditedPhoto = async (payload: EditedPhotoPayload) => {
    const replyRef = replyingTo ?? undefined;
    shouldAutoScrollRef.current = true;
    setScrollAnchorCount(null);
    setReplyingTo(null);

    await sendMessage(conversationId, {
      text: payload.caption,
      imageUri: payload.imageUri,
      imageEdits: payload.imageEdits,
      isHD: payload.isHD,
      isViewOnce: payload.isViewOnce,
      replyTo: replyRef,
    });
  };

  const handlePickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });
    const doc = result.assets?.[0];
    if (result.canceled || !doc?.uri) return;

    const replyRef = replyingTo ?? undefined;
    shouldAutoScrollRef.current = true;
    setScrollAnchorCount(null);
    setReplyingTo(null);

    await sendMessage(conversationId, {
      document: {
        name: doc.name || 'Document',
        sizeBytes: doc.size,
        mimeType: doc.mimeType,
        uri: doc.uri,
      },
      replyTo: replyRef,
    });
  };

  const handleSendLocation = async (location: LocationData) => {
    const replyRef = replyingTo ?? undefined;
    shouldAutoScrollRef.current = true;
    setScrollAnchorCount(null);
    setReplyingTo(null);

    await sendMessage(conversationId, {
      location,
      replyTo: replyRef,
    });
  };

  const handleSendContact = async (contact: SharedContactData) => {
    const replyRef = replyingTo ?? undefined;
    shouldAutoScrollRef.current = true;
    setScrollAnchorCount(null);
    setReplyingTo(null);

    await sendMessage(conversationId, {
      contact,
      replyTo: replyRef,
    });
  };

  const handleCloseLightbox = () => {
    const current = lightboxMessage;
    setLightboxMessage(null);
    if (current?.isViewOnce && !current.viewOnceOpened) {
      void markViewOnceOpened(conversationId, current.id);
    }
  };

  const handleStartVoiceRecord = () => {
    setRecordSeconds(0);
    setRecordSamples([0.45, 0.7, 0.55, 0.85, 0.4]);
    setIsRecordingVoice(true);
  };

  const handleCancelVoiceRecord = () => {
    setIsRecordingVoice(false);
    setRecordSeconds(0);
    setRecordSamples([]);
  };

  const handleSendVoiceRecord = async () => {
    const durationSeconds = Math.max(1, recordSeconds);
    const waveform = buildWaveform(recordSamples);
    const replyRef = replyingTo ?? undefined;

    setIsRecordingVoice(false);
    setRecordSeconds(0);
    setRecordSamples([]);
    shouldAutoScrollRef.current = true;
    setScrollAnchorCount(null);
    setReplyingTo(null);

    await sendMessage(conversationId, {
      voiceNote: {
        durationSeconds,
        waveform,
      },
      replyTo: replyRef,
    });
  };

  const handleOpenMessageActions = (
    msg: Message,
    anchor?: MessageAnchorRect
  ) => {
    setActionMessage(msg);
    setActionAnchor(anchor ?? null);
  };

  const handleCloseMessageActions = () => {
    setActionMessage(null);
    setActionAnchor(null);
  };

  const handleReply = (message: Message) => {
    setEditingMessage(null);
    setReplyingTo({
      messageId: message.id,
      senderId: message.senderId,
      senderName: resolveSenderName(message.senderId, message.senderName),
      text: getMessagePreviewText(message) ?? message.text,
    });
    inputRef.current?.focus();
  };

  const handleStartEdit = (message: Message) => {
    setReplyingTo(null);
    setEditingMessage(message);
    setDraft(message.text);
    inputRef.current?.focus();
  };

  const handleReact = (message: Message, emoji: string) => {
    void toggleReaction(conversationId, message.id, emoji);
  };

  const handleCopy = async (message: Message) => {
    if (!message.text?.trim()) return;
    await Clipboard.setStringAsync(message.text);
    showStatusNotice('Copied');
  };

  const handleDelete = (message: Message, mode: DeleteMessageMode) => {
    if (replyingTo?.messageId === message.id) {
      setReplyingTo(null);
    }
    if (editingMessage?.id === message.id) {
      setEditingMessage(null);
      setDraft('');
    }
    void deleteMessage(conversationId, message.id, mode);
  };

  const handleWebKeyPress = (e: TextInputKeyPressEvent) => {
    if (Platform.OS !== 'web') return;
    const nativeEvent = e.nativeEvent as TextInputKeyPressEvent['nativeEvent'] & {
      shiftKey?: boolean;
    };
    if (nativeEvent.key === 'Enter' && !nativeEvent.shiftKey) {
      e.preventDefault();
      void handleSendText();
    }
  };

  const statusText = preview.conversation.isBroadcast
    ? preview.peer.bio ?? 'Broadcast list'
    : preview.conversation.isGroup
      ? isTyping
        ? 'someone is typing...'
        : preview.peer.bio ?? 'Group chat'
      : isTyping
        ? 'typing...'
        : preview.peer.isOnline
          ? `@${preview.peer.username} • online`
          : `@${preview.peer.username} • last seen ${preview.peer.lastSeen ?? 'recently'}`;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
    >
      {/* Chat Header */}
      <View
        style={[
          styles.header,
          glassWebBlur,
          {
            backgroundColor: glass.headerBg,
            borderBottomColor: glass.cardBorder,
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
          <Pressable
            onPress={() => setContactInfoOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`View ${preview.peer.displayName} details`}
            style={({ pressed }) => [
              styles.peerTrigger,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <Avatar
              name={preview.peer.displayName}
              color={preview.peer.avatarColor}
              size={42}
              isOnline={!isBlocked && preview.peer.isOnline}
            />
            <View style={styles.peerInfo}>
              <View style={styles.peerNameRow}>
                <Text
                  numberOfLines={1}
                  style={[styles.peerName, { color: colors.text }]}
                >
                  {preview.peer.displayName}
                </Text>
                {preview.conversation.isMuted && (
                  <Ionicons
                    name="volume-mute"
                    size={15}
                    color={colors.textMuted}
                  />
                )}
              </View>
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
          </Pressable>
        </View>

        {statusNotice && (
          <View
            style={[
              styles.copiedPill,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.pillActiveBg,
                borderColor: glass.pillActiveBorder,
              },
            ]}
          >
            <Ionicons name="checkmark" size={14} color={colors.primary} />
            <Text style={[styles.copiedText, { color: colors.primary }]}>
              {statusNotice}
            </Text>
          </View>
        )}
      </View>

      {/* Messages List + Floating Scroll-to-Bottom Button */}
      <View style={styles.messagesStage}>
        <ChatWallpaper />
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          initialNumToRender={30}
          onContentSizeChange={() => {
            if (messages.length > 0 && shouldAutoScrollRef.current) {
              listRef.current?.scrollToEnd({
                animated: initialScrollSettledRef.current,
              });
            }
          }}
          onLayout={() => {
            if (messages.length > 0 && !initialScrollSettledRef.current) {
              listRef.current?.scrollToEnd({ animated: false });
            }
          }}
          onScroll={(e) => {
            if (!initialScrollSettledRef.current) return;
            const { contentOffset, contentSize, layoutMeasurement } =
              e.nativeEvent;
            const distanceFromBottom =
              contentSize.height - layoutMeasurement.height - contentOffset.y;
            const nearBottom = distanceFromBottom < 120;
            shouldAutoScrollRef.current = nearBottom;
            if (nearBottom) {
              setScrollAnchorCount((prev) => (prev !== null ? null : prev));
            } else {
              setScrollAnchorCount((prev) =>
                prev === null ? messages.length : prev
              );
            }
          }}
          scrollEventThrottle={100}
          renderItem={({ item, index }) => {
            const prevMsg = index > 0 ? messages[index - 1] : null;
            const showDateDivider =
              !prevMsg ||
              getMessageDateKey(item.createdAt) !==
                getMessageDateKey(prevMsg.createdAt);

            return (
              <>
                {showDateDivider && (
                  <View style={styles.datePillWrap}>
                    <View
                      style={[
                        styles.datePill,
                        glassWebSubtleBlur,
                        glassShadow,
                        {
                          backgroundColor: glass.cardBg,
                          borderColor: glass.cardBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.datePillText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {formatMessageDatePill(item.createdAt)}
                      </Text>
                    </View>
                  </View>
                )}
                <MessageBubble
                  message={item}
                  isMine={item.senderId === user?.id}
                  senderLabel={
                    item.senderId === user?.id
                      ? 'You'
                      : item.senderName ?? preview.peer.displayName.split(' ')[0]
                  }
                  currentUserId={user?.id ?? ''}
                  readReceiptsEnabled={user?.privacy?.readReceipts ?? true}
                  onReact={handleReact}
                  onOpenActions={handleOpenMessageActions}
                  onOpenImage={setLightboxMessage}
                />
              </>
            );
          }}
          contentContainerStyle={styles.messagesContent}
          ListEmptyComponent={
            <View style={styles.emptyThread}>
              <View
                style={[
                  styles.emptyBadge,
                  glassShadow,
                  glassWebBlur,
                  {
                    backgroundColor: glass.cardBg,
                    borderColor: glass.cardBorder,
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
                  Send a message, photo, or voice note —{' '}
                  {preview.peer.displayName.split(' ')[0]} will reply right away
                  in Phase 1 mock mode.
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
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.bubbleReceivedBg,
                      borderColor: glass.bubbleReceivedBorder,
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

        {isScrolledUp && (
          <Pressable
            onPress={scrollToBottom}
            accessibilityRole="button"
            accessibilityLabel="Scroll to bottom"
            style={({ pressed }) => [
              styles.scrollBottomBtn,
              glassWebBlur,
              {
                backgroundColor: glass.cardBg,
                borderColor: glass.cardBorder,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            {unreadBelowCount > 0 && (
              <View
                style={[
                  styles.scrollUnreadBadge,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text style={styles.scrollUnreadText}>
                  {unreadBelowCount > 99 ? '99+' : unreadBelowCount}
                </Text>
              </View>
            )}
            <Ionicons name="chevron-down" size={20} color={colors.text} />
          </Pressable>
        )}
      </View>

      {/* Editing Message Banner */}
      {editingMessage && (
        <View
          style={[
            styles.replyBar,
            glassWebBlur,
            {
              backgroundColor: glass.headerBg,
              borderTopColor: glass.cardBorder,
            },
          ]}
        >
          <View
            style={[styles.replyAccent, { backgroundColor: colors.primary }]}
          />
          <View style={styles.replyBody}>
            <Text style={[styles.replyTitle, { color: colors.primary }]}>
              Editing message
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.replySnippet, { color: colors.textSecondary }]}
            >
              {editingMessage.text}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setEditingMessage(null);
              setDraft('');
            }}
            hitSlop={10}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* Reply / Quote Banner */}
      {replyingTo && (
        <View
          style={[
            styles.replyBar,
            glassWebBlur,
            {
              backgroundColor: glass.headerBg,
              borderTopColor: glass.cardBorder,
            },
          ]}
        >
          <View
            style={[styles.replyAccent, { backgroundColor: colors.primary }]}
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

      {/* Composer / Voice Recorder / Blocked Banner */}
      {isBlocked ? (
        <View
          style={[
            styles.blockedBar,
            glassWebBlur,
            {
              backgroundColor: glass.headerBg,
              borderTopColor: glass.cardBorder,
            },
          ]}
        >
          <Text style={[styles.blockedText, { color: colors.textSecondary }]}>
            You blocked @{preview.peer.username}. Unblock to message.
          </Text>
          <Pressable
            onPress={() => void unblockUser(preview.peer.id)}
            style={({ pressed }) => [
              styles.unblockBtn,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.pillActiveBg,
                borderColor: glass.pillActiveBorder,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <Text style={[styles.unblockBtnText, { color: colors.primary }]}>
              Unblock
            </Text>
          </Pressable>
        </View>
      ) : isRecordingVoice ? (
        <View
          style={[
            styles.composerWrap,
            glassWebBlur,
            {
              backgroundColor: glass.headerBg,
              borderTopColor: glass.cardBorder,
            },
          ]}
        >
          <Pressable
            onPress={handleCancelVoiceRecord}
            accessibilityRole="button"
            accessibilityLabel="Cancel voice recording"
            style={({ pressed }) => [
              styles.attachBtn,
              glassWebSubtleBlur,
              {
                backgroundColor: colors.dangerSoft,
                borderColor: glass.cardBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="trash-outline" size={19} color={colors.danger} />
          </Pressable>

          <View
            style={[
              styles.recordingPill,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.inputBg,
                borderColor: glass.cardBorder,
              },
            ]}
          >
            <View
              style={[styles.recordDot, { backgroundColor: colors.danger }]}
            />
            <Text style={[styles.recordTimer, { color: colors.text }]}>
              {formatDurationSeconds(recordSeconds)}
            </Text>
            <View style={styles.liveWave}>
              {recordSamples.slice(-14).map((lvl, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.liveBar,
                    {
                      height: Math.max(5, Math.round(lvl * 20)),
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          <Pressable
            onPress={() => void handleSendVoiceRecord()}
            accessibilityRole="button"
            accessibilityLabel="Send voice message"
            style={({ pressed }) => [
              styles.sendWrap,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <LinearGradient
              colors={[colors.peachStart, colors.peachEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.sendButton}
            >
              <Ionicons name="send" size={16} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        </View>
      ) : (
        <View
          style={[
            styles.composerWrap,
            glassWebBlur,
            {
              backgroundColor: glass.headerBg,
              borderTopColor: glass.cardBorder,
            },
          ]}
        >
          <Pressable
            onPress={() => void handleOpenCamera()}
            accessibilityRole="button"
            accessibilityLabel="Open camera"
            style={({ pressed }) => [
              styles.attachBtn,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.pillBg,
                borderColor: glass.cardBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="camera-outline" size={18} color={colors.primary} />
          </Pressable>

          <View
            style={[
              styles.inputShell,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.inputBg,
                borderColor: glass.cardBorder,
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
              numberOfLines={1}
              maxLength={1000}
              style={[styles.input, { color: colors.text }]}
            />
            <Pressable
              onPress={() => setAttachmentMenuOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Share attachment"
              hitSlop={6}
              style={({ pressed }) => [
                styles.clipBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Ionicons
                name="attach"
                size={20}
                color={colors.primary}
                style={styles.clipIcon}
              />
            </Pressable>
          </View>

          {canSendText ? (
            <Pressable
              onPress={() => void handleSendText()}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              style={({ pressed }) => [
                styles.sendWrap,
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <LinearGradient
                colors={[colors.peachStart, colors.peachEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.sendButton}
              >
                <Ionicons
                  name={editingMessage ? 'checkmark' : 'send'}
                  size={editingMessage ? 18 : 16}
                  color="#FFFFFF"
                />
              </LinearGradient>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleStartVoiceRecord}
              accessibilityRole="button"
              accessibilityLabel="Record voice message"
              style={({ pressed }) => [
                styles.sendWrap,
                { opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <LinearGradient
                colors={[colors.peachStart, colors.peachEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.sendButton}
              >
                <Ionicons name="mic" size={18} color="#FFFFFF" />
              </LinearGradient>
            </Pressable>
          )}
        </View>
      )}

      {/* Attachment Picker Modal */}
      <AttachmentModal
        key={`attach-${attachmentMenuOpen ? 'open' : 'closed'}`}
        visible={attachmentMenuOpen}
        users={directoryUsers}
        onClose={() => setAttachmentMenuOpen(false)}
        onPickGallery={() => {
          void handlePickImage();
        }}
        onPickDocument={() => {
          void handlePickDocument();
        }}
        onSendLocation={(loc) => {
          void handleSendLocation(loc);
        }}
        onSendContact={(contact) => {
          void handleSendContact(contact);
        }}
      />

      {/* Contact Info Modal */}
      <ContactInfoModal
        key={`contact-info-${preview.peer.id}-${contactInfoOpen ? 'open' : 'closed'}`}
        visible={contactInfoOpen}
        preview={preview}
        messages={messages}
        isBlocked={isBlocked}
        hasLockPin={hasChatLockPin}
        onClose={() => setContactInfoOpen(false)}
        onFocusComposer={() => {
          inputRef.current?.focus();
        }}
        onOpenMedia={(mediaMsg) => setLightboxMessage(mediaMsg)}
        onTogglePin={() => {
          void togglePinConversation(conversationId);
        }}
        onToggleMute={() => {
          void toggleMuteConversation(conversationId);
        }}
        onToggleArchive={() => {
          void toggleArchiveConversation(conversationId);
        }}
        onToggleBlock={() => {
          if (isBlocked) {
            void unblockUser(preview.peer.id);
          } else {
            void blockUser(preview.peer.id);
          }
        }}
        onLockChat={(pin) => lockConversation(conversationId, pin)}
        onUnlockChat={() => unlockConversation(conversationId)}
        onLocked={() => {
          if (onChatLocked) {
            onChatLocked(conversationId);
          } else if (onBack) {
            onBack();
          }
        }}
        onDeleteChat={() => {
          void deleteConversation(conversationId);
          if (onBack) onBack();
        }}
      />

      {/* Web Live Camera Modal */}
      <WebCameraModal
        visible={webCameraOpen}
        onClose={() => setWebCameraOpen(false)}
        onCapture={(capturedDraft) => setPhotoDraft(capturedDraft)}
        onFallbackPicker={() => {
          void handlePickImage();
        }}
      />

      {/* Photo Upload Editor Modal */}
      <ImageEditorModal
        key={`photo-editor-${photoDraft?.uri ?? 'closed'}`}
        draft={photoDraft}
        onClose={() => setPhotoDraft(null)}
        onSend={handleSendEditedPhoto}
      />

      {/* Message Options Modal */}
      <MessageActionsModal
        key={`msg-actions-${actionMessage?.id ?? 'closed'}`}
        message={actionMessage}
        anchor={actionAnchor}
        currentUserId={user?.id ?? ''}
        senderName={
          actionMessage
            ? resolveSenderName(
                actionMessage.senderId,
                actionMessage.senderName
              )
            : ''
        }
        onClose={handleCloseMessageActions}
        onReact={(emoji) => {
          if (actionMessage) handleReact(actionMessage, emoji);
        }}
        onReply={() => {
          if (actionMessage) handleReply(actionMessage);
        }}
        onForward={() => {
          if (actionMessage) setForwardingMessage(actionMessage);
        }}
        onEdit={() => {
          if (actionMessage) handleStartEdit(actionMessage);
        }}
        onToggleStar={() => {
          if (actionMessage) {
            void toggleStarMessage(conversationId, actionMessage.id);
          }
        }}
        onCopy={() => {
          if (actionMessage) void handleCopy(actionMessage);
        }}
        onDelete={(mode) => {
          if (actionMessage) handleDelete(actionMessage, mode);
        }}
      />

      {/* Forward Message Modal */}
      <ForwardMessageModal
        key={`forward-${forwardingMessage?.id ?? 'closed'}`}
        message={forwardingMessage}
        currentConversationId={conversationId}
        conversations={conversations}
        directoryUsers={directoryUsers}
        onClose={() => setForwardingMessage(null)}
        onForward={async (convIds, userIds) => {
          if (!forwardingMessage) return;
          const sentCount = await forwardMessage(
            forwardingMessage,
            convIds,
            userIds
          );
          if (sentCount > 0) {
            showStatusNotice(
              sentCount === 1 ? 'Forwarded' : `Forwarded (${sentCount})`
            );
          }
        }}
      />

      {/* Photo Lightbox Preview Modal (Standard + View Once) */}
      <Modal
        visible={Boolean(lightboxMessage?.imageUri)}
        transparent
        animationType="fade"
        onRequestClose={handleCloseLightbox}
      >
        <View style={[styles.lightboxBackdrop, glassWebModalBackdropBlur]}>
          <View style={styles.lightboxTopBar}>
            <View style={styles.lightboxBadges}>
              {lightboxMessage?.isViewOnce && (
                <View style={styles.lightboxPill}>
                  <Text style={styles.lightboxPillText}>
                    View Once • Closes permanently
                  </Text>
                </View>
              )}
              {lightboxMessage?.isHD && (
                <View style={styles.lightboxPill}>
                  <Text style={styles.lightboxPillText}>HD</Text>
                </View>
              )}
            </View>
            <Pressable
              onPress={handleCloseLightbox}
              style={styles.lightboxClose}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </Pressable>
          </View>

          {lightboxMessage?.imageUri && (
            <View
              onLayout={(e) => {
                const { width, height } = e.nativeEvent.layout;
                if (width > 0 && height > 0) {
                  setLightboxSize({ width, height });
                }
              }}
              style={styles.lightboxMediaWrap}
            >
              <Image
                source={{ uri: lightboxMessage.imageUri }}
                resizeMode="contain"
                style={styles.lightboxImage}
              />
              {lightboxMessage.imageEdits && (
                <ImageOverlayLayer
                  edits={lightboxMessage.imageEdits}
                  width={lightboxSize.width}
                  height={lightboxSize.height}
                />
              )}
            </View>
          )}

          {Boolean(lightboxMessage?.text) && (
            <Text style={styles.lightboxCaption}>{lightboxMessage?.text}</Text>
          )}
        </View>
      </Modal>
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
  peerTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  peerInfo: {
    flex: 1,
    gap: 2,
  },
  peerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  peerName: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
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
  messagesStage: {
    flex: 1,
    position: 'relative',
  },
  datePillWrap: {
    alignItems: 'center',
    marginVertical: 10,
  },
  datePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  datePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scrollBottomBtn: {
    position: 'absolute',
    right: 16,
    bottom: 14,
    width: 40,
    height: 40,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3B211A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 4,
  },
  scrollUnreadBadge: {
    position: 'absolute',
    top: -8,
    minWidth: 20,
    height: 20,
    borderRadius: radii.full,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollUnreadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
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
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  replyAccent: {
    width: 3,
    height: 28,
    borderRadius: radii.full,
  },
  replyBody: {
    flex: 1,
    gap: 1,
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
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderTopWidth: 1,
    gap: 6,
  },
  attachBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputShell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 18,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 6,
    minHeight: 36,
    maxHeight: 108,
    gap: 6,
  },
  input: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 1,
    maxHeight: 92,
    outlineStyle: 'none',
  } as object,
  clipBtn: {
    width: 24,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clipIcon: {
    transform: [{ rotate: '45deg' }],
  },
  recordingPill: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recordDot: {
    width: 9,
    height: 9,
    borderRadius: radii.full,
  },
  recordTimer: {
    fontSize: 13,
    fontWeight: '700',
    minWidth: 36,
  },
  liveWave: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    overflow: 'hidden',
  },
  liveBar: {
    width: 3,
    borderRadius: radii.full,
  },
  sendWrap: {},
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  blockedText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  unblockBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  unblockBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  lightboxTopBar: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    right: 20,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lightboxBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  lightboxPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  lightboxPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  lightboxClose: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxMediaWrap: {
    width: '100%',
    height: '78%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
  lightboxCaption: {
    color: '#FFFFFF',
    fontSize: 15,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
