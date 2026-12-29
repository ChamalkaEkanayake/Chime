import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { LiquidBackdrop } from '@/components/LiquidBackdrop';
import {
  getGlassTokens,
  glassShadow,
  glassWebBlur,
  glassWebSubtleBlur,
  radii,
  spacing,
} from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { getMessagePreviewText } from '@/services/mockChatService';
import type { StarredMessageItem } from '@/types/chat';
import {
  formatConversationTimestamp,
  formatMessageTime,
} from '@/utils/formatTime';

export default function StarredMessagesScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const { user } = useAuth();
  const { starredMessages, toggleStarMessage } = useChat();

  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filteredItems = useMemo<StarredMessageItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return starredMessages;
    return starredMessages.filter(({ message, peer }) => {
      const text = (getMessagePreviewText(message) ?? '').toLowerCase();
      return (
        text.includes(q) ||
        peer.displayName.toLowerCase().includes(q) ||
        peer.username.toLowerCase().includes(q)
      );
    });
  }, [starredMessages, query]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/profile');
    }
  };

  const handleCopy = async (item: StarredMessageItem) => {
    const content = item.message.text?.trim();
    if (!content) return;
    await Clipboard.setStringAsync(content);
    setCopiedId(item.message.id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedId(null);
    }, 1500);
  };

  if (!user) return null;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <LiquidBackdrop />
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
        <View style={styles.topLeft}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={({ pressed }) => [
              styles.backBtn,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.topTitle, { color: colors.text }]}>
            Starred Messages
          </Text>
        </View>

        <View
          style={[
            styles.countPill,
            glassWebSubtleBlur,
            {
              backgroundColor: glass.pillActiveBg,
              borderColor: glass.pillActiveBorder,
              borderWidth: 1,
            },
          ]}
        >
          <Ionicons name="star" size={13} color={colors.primary} />
          <Text style={[styles.countText, { color: colors.primary }]}>
            {starredMessages.length}
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBar,
            glassWebBlur,
            {
              backgroundColor: glass.cardBg,
              borderColor: glass.cardBorder,
            },
          ]}
        >
          <Ionicons name="search" size={17} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search saved notes, addresses, links..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={17}
                color={colors.textMuted}
              />
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.message.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          filteredItems.length === 0 ? styles.emptyList : styles.listContent
        }
        renderItem={({ item }) => {
          const { message, peer, conversationId } = item;
          const isMine = message.senderId === user.id;
          const directionLabel = isMine
            ? `You → ${peer.displayName}`
            : `${peer.displayName} → You`;
          const hasText = Boolean(message.text?.trim());
          const isCopied = copiedId === message.id;

          return (
            <View
              style={[
                styles.card,
                glassShadow,
                glassWebBlur,
                {
                  backgroundColor: glass.cardBg,
                  borderColor: glass.cardBorder,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                <Avatar
                  name={peer.displayName}
                  color={peer.avatarColor}
                  size={34}
                />
                <View style={styles.cardMeta}>
                  <Text
                    numberOfLines={1}
                    style={[styles.directionText, { color: colors.text }]}
                  >
                    {directionLabel}
                  </Text>
                  <Text style={[styles.dateText, { color: colors.textMuted }]}>
                    {formatConversationTimestamp(message.createdAt)} •{' '}
                    {formatMessageTime(message.createdAt)}
                  </Text>
                </View>
                <Ionicons name="star" size={16} color={colors.primary} />
              </View>

              {message.imageUri && !message.isViewOnce && (
                <Image
                  source={{ uri: message.imageUri }}
                  resizeMode="cover"
                  style={styles.thumbImage}
                />
              )}

              <Text
                selectable
                style={[styles.messageBody, { color: colors.text }]}
              >
                {hasText
                  ? message.text
                  : getMessagePreviewText(message) ?? ''}
              </Text>

              <View
                style={[styles.cardActions, { borderTopColor: colors.divider }]}
              >
                {hasText && (
                  <Pressable
                    onPress={() => void handleCopy(item)}
                    style={({ pressed }) => [
                      styles.actionChip,
                      glassWebSubtleBlur,
                      {
                        backgroundColor: glass.pillBg,
                        borderColor: glass.cardBorder,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name={isCopied ? 'checkmark' : 'copy-outline'}
                      size={14}
                      color={isCopied ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.actionChipText,
                        {
                          color: isCopied
                            ? colors.primary
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {isCopied ? 'Copied' : 'Copy'}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() =>
                    void toggleStarMessage(conversationId, message.id)
                  }
                  style={({ pressed }) => [
                    styles.actionChip,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.pillBg,
                      borderColor: glass.cardBorder,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="star-outline"
                    size={14}
                    color={colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.actionChipText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Unstar
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/chat/[id]',
                      params: { id: conversationId },
                    })
                  }
                  style={({ pressed }) => [
                    styles.actionChip,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.pillActiveBg,
                      borderColor: glass.pillActiveBorder,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={14}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.actionChipText, { color: colors.primary }]}
                  >
                    Open Chat
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View
              style={[
                styles.emptyIconCircle,
                glassWebSubtleBlur,
                {
                  backgroundColor: glass.pillActiveBg,
                  borderColor: glass.pillActiveBorder,
                  borderWidth: 1,
                },
              ]}
            >
              <Ionicons name="star-outline" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {query ? 'No matching starred messages' : 'No starred messages yet'}
            </Text>
            <Text
              style={[styles.emptySubtitle, { color: colors.textSecondary }]}
            >
              {query
                ? 'Try a different keyword or contact name.'
                : 'Tap the down arrow on any message in a chat and choose "Star message" to save addresses, notes, or links here.'}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: {
    paddingRight: 2,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  countText: {
    fontSize: 13,
    fontWeight: '800',
  },
  searchWrap: {
    width: '100%',
    maxWidth: 700,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    outlineStyle: 'none',
  } as object,
  listContent: {
    width: '100%',
    maxWidth: 700,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardMeta: {
    flex: 1,
    gap: 1,
  },
  directionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 11,
  },
  thumbImage: {
    width: '100%',
    height: 160,
    borderRadius: radii.md,
    marginTop: 2,
  },
  messageBody: {
    fontSize: 15,
    lineHeight: 21,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  actionChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: 340,
    alignSelf: 'center',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
