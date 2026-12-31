import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Avatar } from '@/components/Avatar';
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
import {
  getMessagePreviewText,
  matchesUserQuery,
} from '@/services/mockChatService';
import type { ConversationPreview, Message, User } from '@/types/chat';

interface ForwardTarget {
  key: string;
  conversationId?: string;
  userId?: string;
  title: string;
  subtitle: string;
  avatarColor: string;
  avatarUri?: string;
  isOnline?: boolean;
  searchUser: Pick<User, 'displayName' | 'username' | 'email'>;
}

interface ForwardMessageModalProps {
  message: Message | null;
  currentConversationId: string;
  conversations: ConversationPreview[];
  directoryUsers: User[];
  onClose: () => void;
  onForward: (
    conversationIds: string[],
    userIds: string[]
  ) => Promise<void>;
}

export function ForwardMessageModal({
  message,
  currentConversationId,
  conversations,
  directoryUsers,
  onClose,
  onForward,
}: ForwardMessageModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);

  const [query, setQuery] = useState('');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  const allTargets = useMemo<ForwardTarget[]>(() => {
    const items: ForwardTarget[] = [];
    const existingPeerIds = new Set<string>();

    for (const item of conversations) {
      if (item.conversation.isLocked) continue;
      if (item.conversation.id === currentConversationId) continue;

      if (!item.conversation.isGroup && !item.conversation.isBroadcast) {
        existingPeerIds.add(item.peer.id);
      }

      items.push({
        key: `conv:${item.conversation.id}`,
        conversationId: item.conversation.id,
        title: item.peer.displayName,
        subtitle: item.conversation.isGroup
          ? item.peer.bio ?? 'Group'
          : item.conversation.isBroadcast
            ? item.peer.bio ?? 'Broadcast list'
            : `@${item.peer.username}`,
        avatarColor: item.peer.avatarColor,
        avatarUri: item.peer.avatarUri,
        isOnline: item.peer.isOnline,
        searchUser: item.peer,
      });
    }

    for (const u of directoryUsers) {
      if (existingPeerIds.has(u.id)) continue;
      items.push({
        key: `user:${u.id}`,
        userId: u.id,
        title: u.displayName,
        subtitle: `@${u.username} • ${u.email}`,
        avatarColor: u.avatarColor,
        avatarUri: u.avatarUri,
        isOnline: u.isOnline,
        searchUser: u,
      });
    }

    return items;
  }, [conversations, directoryUsers, currentConversationId]);

  const filteredTargets = useMemo(() => {
    if (!query.trim()) return allTargets;
    return allTargets.filter((t) => matchesUserQuery(t.searchUser, query));
  }, [allTargets, query]);

  if (!message) return null;

  const previewText = getMessagePreviewText(message) ?? 'Attachment';

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleConfirmForward = async () => {
    if (selectedKeys.length === 0 || sending) return;
    setSending(true);
    try {
      const convIds: string[] = [];
      const userIds: string[] = [];
      for (const key of selectedKeys) {
        if (key.startsWith('conv:')) {
          convIds.push(key.slice(5));
        } else if (key.startsWith('user:')) {
          userIds.push(key.slice(5));
        }
      }
      await onForward(convIds, userIds);
      onClose();
    } finally {
      setSending(false);
    }
  };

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
          style={[
            styles.card,
            glassShadow,
            glassWebBlur,
            {
              backgroundColor: glass.modalBg,
              borderColor: glass.cardBorder,
            },
          ]}
        >
          <View
            style={[styles.header, { borderBottomColor: glass.cardBorder }]}
          >
            <View>
              <Text style={[styles.title, { color: colors.text }]}>
                Forward Message
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {selectedKeys.length === 0
                  ? 'Choose chats or groups'
                  : `${selectedKeys.length} selected`}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View
            style={[
              styles.snippetBox,
              {
                backgroundColor: glass.inputBg,
                borderColor: glass.cardBorder,
              },
            ]}
          >
            <Ionicons
              name="arrow-redo-outline"
              size={14}
              color={colors.primary}
            />
            <Text
              numberOfLines={1}
              style={[styles.snippetText, { color: colors.textSecondary }]}
            >
              {previewText}
            </Text>
          </View>

          <View
            style={[
              styles.searchBox,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.inputBg,
                borderColor: glass.cardBorder,
              },
            ]}
          >
            <Ionicons name="search" size={17} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search chats, groups, email, or @username..."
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

          <FlatList
            data={filteredTargets}
            keyExtractor={(item) => item.key}
            style={styles.list}
            renderItem={({ item }) => {
              const checked = selectedKeys.includes(item.key);
              return (
                <Pressable
                  onPress={() => toggleKey(item.key)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      backgroundColor: checked
                        ? glass.pillActiveBg
                        : pressed
                          ? glass.pillBg
                          : 'transparent',
                      borderBottomColor: glass.cardBorder,
                    },
                  ]}
                >
                  <Avatar
                    name={item.title}
                    color={item.avatarColor}
                    imageUri={item.avatarUri}
                    size={40}
                    isOnline={item.isOnline}
                  />
                  <View style={styles.rowText}>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowTitle, { color: colors.text }]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowSub, { color: colors.textSecondary }]}
                    >
                      {item.subtitle}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: checked
                          ? colors.primary
                          : 'transparent',
                        borderColor: checked
                          ? colors.primary
                          : glass.cardBorder,
                      },
                    ]}
                  >
                    {checked && (
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    )}
                  </View>
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={{ color: colors.textSecondary }}>
                  No matching chats or contacts
                </Text>
              </View>
            }
          />

          <View
            style={[styles.footer, { borderTopColor: glass.cardBorder }]}
          >
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.cancelBtn,
                glassWebSubtleBlur,
                {
                  backgroundColor: glass.pillBg,
                  borderColor: glass.cardBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.cancelText, { color: colors.text }]}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleConfirmForward()}
              disabled={selectedKeys.length === 0 || sending}
              style={({ pressed }) => [
                styles.forwardWrap,
                {
                  opacity:
                    selectedKeys.length === 0 || sending
                      ? 0.5
                      : pressed
                        ? 0.85
                        : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[colors.peachStart, colors.peachEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.forwardBtn}
              >
                {sending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="arrow-redo" size={15} color="#FFFFFF" />
                    <Text style={styles.forwardText}>
                      {selectedKeys.length > 0
                        ? `Forward (${selectedKeys.length})`
                        : 'Forward'}
                    </Text>
                  </>
                )}
              </LinearGradient>
            </Pressable>
          </View>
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
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '82%',
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  snippetBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  snippetText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
    height: 40,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    outlineStyle: 'none',
  } as object,
  list: {
    flexGrow: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radii.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
  },
  forwardWrap: {
    flex: 1.3,
  },
  forwardBtn: {
    flexDirection: 'row',
    gap: 6,
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forwardText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
