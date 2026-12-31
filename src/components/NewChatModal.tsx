import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import {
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
import { matchesUserQuery } from '@/services/mockChatService';
import type { User } from '@/types/chat';

interface NewChatModalProps {
  visible: boolean;
  users: User[];
  onClose: () => void;
  onSelectUser: (peer: User) => void;
}

export function NewChatModal({
  visible,
  users,
  onClose,
  onSelectUser,
}: NewChatModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const [query, setQuery] = useState('');

  const filteredUsers = useMemo(() => {
    return users.filter((u) => matchesUserQuery(u, query));
  }, [users, query]);

  const handlePick = (peer: User) => {
    setQuery('');
    onSelectUser(peer);
  };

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
            styles.card,
            glassShadow,
            glassWebBlur,
            {
              backgroundColor: glass.modalBg,
              borderColor: glass.cardBorder,
            },
          ]}
        >
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: colors.text }]}>
              Start New Chat
            </Text>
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
              styles.searchBox,
              glassWebSubtleBlur,
              {
                backgroundColor: glass.inputBg,
                borderColor: glass.cardBorder,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by email, @username, or name..."
              placeholderTextColor={colors.textMuted}
              autoFocus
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
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            style={styles.list}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handlePick(item)}
                style={({ pressed }) => [
                  styles.userRow,
                  {
                    backgroundColor: pressed
                      ? glass.pillActiveBg
                      : 'transparent',
                    borderBottomColor: glass.cardBorder,
                  },
                ]}
              >
                <Avatar
                  name={item.displayName}
                  color={item.avatarColor}
                  size={44}
                  isOnline={item.isOnline}
                />
                <View style={styles.userText}>
                  <Text style={[styles.userName, { color: colors.text }]}>
                    {item.displayName}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.userMeta, { color: colors.textSecondary }]}
                  >
                    @{item.username} • {item.email}
                  </Text>
                </View>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>
            )}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={{ color: colors.textSecondary }}>
                  No users found matching &ldquo;{query}&rdquo;
                </Text>
              </View>
            }
          />
        </View>
      </View>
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
    maxHeight: '78%',
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    outlineStyle: 'none',
  } as object,
  list: {
    flexGrow: 0,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  userText: {
    flex: 1,
    gap: 2,
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
  },
  userMeta: {
    fontSize: 13,
  },
  emptyWrap: {
    padding: spacing.xl,
    alignItems: 'center',
  },
});
