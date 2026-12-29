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
import type { User } from '@/types/chat';

interface BlockUserModalProps {
  visible: boolean;
  users: User[];
  blockedUserIds: string[];
  onClose: () => void;
  onBlockUser: (peerId: string) => void;
}

export function BlockUserModal({
  visible,
  users,
  blockedUserIds,
  onClose,
  onBlockUser,
}: BlockUserModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const [query, setQuery] = useState('');

  const availableUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (blockedUserIds.includes(u.id)) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
      );
    });
  }, [users, blockedUserIds, query]);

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
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              Block Contact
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
              placeholder="Search contact to block..."
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
            />
          </View>

          <FlatList
            data={availableUsers}
            keyExtractor={(item) => item.id}
            style={styles.list}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onBlockUser(item.id);
                  setQuery('');
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.userRow,
                  {
                    backgroundColor: pressed
                      ? colors.dangerSoft
                      : 'transparent',
                    borderBottomColor: colors.divider,
                  },
                ]}
              >
                <Avatar
                  name={item.displayName}
                  color={item.avatarColor}
                  size={42}
                />
                <View style={styles.userText}>
                  <Text style={[styles.userName, { color: colors.text }]}>
                    {item.displayName}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.userMeta, { color: colors.textSecondary }]}
                  >
                    @{item.username}
                  </Text>
                </View>
                <View
                  style={[
                    styles.blockBadge,
                    { backgroundColor: colors.dangerSoft },
                  ]}
                >
                  <Text style={[styles.blockText, { color: colors.danger }]}>
                    Block
                  </Text>
                </View>
              </Pressable>
            )}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={{ color: colors.textSecondary }}>
                  No contacts available to block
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
    maxWidth: 420,
    maxHeight: '76%',
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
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
  blockBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  blockText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyWrap: {
    padding: spacing.xl,
    alignItems: 'center',
  },
});
