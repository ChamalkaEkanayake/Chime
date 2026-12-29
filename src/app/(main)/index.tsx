import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/BrandLogo';
import { ChatActionsModal } from '@/components/ChatActionsModal';
import { ChatListItem } from '@/components/ChatListItem';
import { ChatThread } from '@/components/ChatThread';
import { ChatWallpaper } from '@/components/ChatWallpaper';
import { LiquidBackdrop } from '@/components/LiquidBackdrop';
import { NewChatModal } from '@/components/NewChatModal';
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
import type { ConversationPreview, User } from '@/types/chat';

const SPLIT_BREAKPOINT = 768;

export default function ChatsHomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isSplitView = width >= SPLIT_BREAKPOINT;

  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const { user } = useAuth();
  const {
    conversations,
    directoryUsers,
    typingConversationIds,
    startChatWithUser,
    togglePinConversation,
    toggleMuteConversation,
    toggleArchiveConversation,
    deleteConversation,
  } = useChat();

  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [menuPreview, setMenuPreview] = useState<ConversationPreview | null>(
    null
  );
  const [newChatOpen, setNewChatOpen] = useState(false);

  const archivedCount = useMemo(
    () => conversations.filter((c) => Boolean(c.conversation.isArchived)).length,
    [conversations]
  );

  const isShowingArchived = showArchived && archivedCount > 0;

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const scoped = conversations.filter(({ conversation }) =>
      isShowingArchived
        ? Boolean(conversation.isArchived)
        : !conversation.isArchived
    );
    if (!q) return scoped;
    return scoped.filter(
      ({ peer, conversation }) =>
        peer.displayName.toLowerCase().includes(q) ||
        peer.username.toLowerCase().includes(q) ||
        (conversation.lastMessageText ?? '').toLowerCase().includes(q)
    );
  }, [conversations, searchQuery, isShowingArchived]);

  const activePreview = useMemo<ConversationPreview | null>(() => {
    if (!activeConversationId) return null;
    return (
      conversations.find((c) => c.conversation.id === activeConversationId) ??
      null
    );
  }, [conversations, activeConversationId]);

  const openConversation = (preview: ConversationPreview) => {
    if (isSplitView) {
      setActiveConversationId(preview.conversation.id);
    } else {
      router.push({
        pathname: '/chat/[id]',
        params: { id: preview.conversation.id },
      });
    }
  };

  const handleSelectNewChatUser = async (peer: User) => {
    setNewChatOpen(false);
    const preview = await startChatWithUser(peer.id);
    openConversation(preview);
  };

  if (!user) return null;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <LiquidBackdrop />
      <View style={styles.shell}>
        {/* Left Sidebar / Mobile Chats List */}
        <View
          style={[
            styles.sidebar,
            isSplitView && styles.sidebarSplit,
            glassWebBlur,
            {
              backgroundColor: glass.headerBg,
              borderRightColor: glass.cardBorder,
            },
          ]}
        >
          {/* App Header */}
          <View
            style={[
              styles.header,
              {
                borderBottomColor: glass.cardBorder,
              },
            ]}
          >
            <Pressable
              onPress={() => router.push('/profile')}
              accessibilityRole="button"
              accessibilityLabel="Open profile and settings"
              style={({ pressed }) => [
                styles.brandRow,
                { opacity: pressed ? 0.78 : 1 },
              ]}
            >
              <BrandLogo size={38} />
              <View style={styles.userBadge}>
                <Text style={[styles.appTitle, { color: colors.text }]}>
                  Chime
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.handleText, { color: colors.textSecondary }]}
                >
                  {user.displayName} • @{user.username}
                </Text>
              </View>
            </Pressable>

            <View style={styles.headerActions}>
              <Pressable
                onPress={() => router.push('/profile')}
                accessibilityRole="button"
                accessibilityLabel="Profile and settings"
                style={({ pressed }) => [
                  styles.iconBtn,
                  glassWebSubtleBlur,
                  {
                    backgroundColor: glass.pillBg,
                    borderColor: glass.cardBorder,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>
          </View>

          {/* Search */}
          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBar,
                glassWebSubtleBlur,
                {
                  backgroundColor: glass.inputBg,
                  borderColor: glass.cardBorder,
                },
              ]}
            >
              <Ionicons name="search" size={17} color={colors.textMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search chats or @username..."
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <Ionicons
                    name="close-circle"
                    size={17}
                    color={colors.textMuted}
                  />
                </Pressable>
              )}
            </View>
          </View>

          {/* Archived Chats Toggle */}
          {(archivedCount > 0 || isShowingArchived) && (
            <Pressable
              onPress={() => setShowArchived((prev) => !prev)}
              style={({ pressed }) => [
                styles.archivedBar,
                {
                  backgroundColor: isShowingArchived
                    ? glass.pillActiveBg
                    : 'transparent',
                  borderBottomColor: glass.cardBorder,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <View style={styles.archivedLeft}>
                <Ionicons
                  name={
                    isShowingArchived ? 'arrow-back' : 'archive-outline'
                  }
                  size={18}
                  color={colors.primary}
                />
                <Text style={[styles.archivedTitle, { color: colors.text }]}>
                  {isShowingArchived ? 'Back to Chats' : 'Archived Chats'}
                </Text>
              </View>
              {!isShowingArchived && (
                <Text style={[styles.archivedCount, { color: colors.primary }]}>
                  {archivedCount}
                </Text>
              )}
            </Pressable>
          )}

          {/* Conversations List */}
          <FlatList
            data={filteredConversations}
            keyExtractor={(item) => item.conversation.id}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <ChatListItem
                item={item}
                currentUserId={user.id}
                isActive={
                  isSplitView && activeConversationId === item.conversation.id
                }
                isTyping={Boolean(typingConversationIds[item.conversation.id])}
                onPress={() => openConversation(item)}
                onLongPress={() => setMenuPreview(item)}
              />
            )}
            contentContainerStyle={
              filteredConversations.length === 0
                ? styles.emptyList
                : styles.listContent
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons
                  name="chatbubble-outline"
                  size={34}
                  color={colors.primary}
                />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {searchQuery ? 'No matching chats' : 'No conversations yet'}
                </Text>
                <Text
                  style={[styles.emptyBody, { color: colors.textSecondary }]}
                >
                  {searchQuery
                    ? 'Try another name or @username.'
                    : 'Tap the compose button to message a friend on Chime.'}
                </Text>
                {!searchQuery && (
                  <Pressable
                    onPress={() => setNewChatOpen(true)}
                    style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
                  >
                    <LinearGradient
                      colors={[colors.peachStart, colors.peachEnd]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.newChatPill}
                    >
                      <Ionicons name="add" size={18} color="#FFFFFF" />
                      <Text style={styles.newChatPillText}>New Chat</Text>
                    </LinearGradient>
                  </Pressable>
                )}
              </View>
            }
          />

          {/* Bottom-Right Floating New Chat Button */}
          <Pressable
            onPress={() => setNewChatOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Start new chat"
            style={({ pressed }) => [
              styles.fabWrap,
              { opacity: pressed ? 0.86 : 1 },
            ]}
          >
            <LinearGradient
              colors={[colors.peachStart, colors.peachEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.fab}
            >
              <Ionicons name="add" size={26} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        </View>

        {/* Desktop / PC Browser Right Pane */}
        {isSplitView && (
          <View style={styles.detailPane}>
            {activePreview ? (
              <ChatThread
                key={activePreview.conversation.id}
                preview={activePreview}
              />
            ) : (
              <View style={styles.welcomePane}>
                <ChatWallpaper />
                <View
                  style={[
                    styles.welcomeCard,
                    glassShadow,
                    glassWebBlur,
                    {
                      backgroundColor: glass.cardBg,
                      borderColor: glass.cardBorder,
                    },
                  ]}
                >
                  <BrandLogo size={88} />
                  <Text style={[styles.welcomeTitle, { color: colors.text }]}>
                    Chime for Web & Mobile
                  </Text>
                  <Text
                    style={[
                      styles.welcomeSubtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Select a conversation on the left or start a new 1-on-1 chat.
                    Built with Expo + React Native so you can test right here
                    and ship to Android later.
                  </Text>
                  <Pressable
                    onPress={() => setNewChatOpen(true)}
                    style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
                  >
                    <LinearGradient
                      colors={[colors.peachStart, colors.peachEnd]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.newChatPill}
                    >
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={17}
                        color="#FFFFFF"
                      />
                      <Text style={styles.newChatPillText}>
                        Start a New Chat
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        )}
      </View>

      <NewChatModal
        visible={newChatOpen}
        users={directoryUsers}
        onClose={() => setNewChatOpen(false)}
        onSelectUser={handleSelectNewChatUser}
      />

      <ChatActionsModal
        key={`chat-menu-${menuPreview?.conversation.id ?? 'closed'}`}
        preview={menuPreview}
        onClose={() => setMenuPreview(null)}
        onTogglePin={() => {
          if (menuPreview) {
            void togglePinConversation(menuPreview.conversation.id);
          }
        }}
        onToggleMute={() => {
          if (menuPreview) {
            void toggleMuteConversation(menuPreview.conversation.id);
          }
        }}
        onToggleArchive={() => {
          if (menuPreview) {
            const targetId = menuPreview.conversation.id;
            if (activeConversationId === targetId && !isShowingArchived) {
              setActiveConversationId(null);
            }
            void toggleArchiveConversation(targetId);
          }
        }}
        onDeleteChat={() => {
          if (menuPreview) {
            const targetId = menuPreview.conversation.id;
            if (activeConversationId === targetId) {
              setActiveConversationId(null);
            }
            void deleteConversation(targetId);
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  shell: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    flex: 1,
    position: 'relative',
  },
  sidebarSplit: {
    flex: 0,
    width: 370,
    maxWidth: '40%',
    minWidth: 310,
    borderRightWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  userBadge: {
    flex: 1,
    gap: 1,
  },
  appTitle: {
    fontSize: 19,
    fontWeight: '800',
  },
  handleText: {
    fontSize: 12,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  archivedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  archivedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  archivedTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  archivedCount: {
    fontSize: 13,
    fontWeight: '800',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    outlineStyle: 'none',
  } as object,
  listContent: {
    paddingBottom: 88,
  },
  fabWrap: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    borderRadius: radii.full,
    shadowColor: '#3B211A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  emptyBody: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  newChatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderRadius: radii.full,
    marginTop: spacing.sm,
  },
  newChatPillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  detailPane: {
    flex: 1,
  },
  welcomePane: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  welcomeCard: {
    maxWidth: 400,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.md,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});
