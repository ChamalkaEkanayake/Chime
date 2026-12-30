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
import type { ConversationPreview, User } from '@/types/chat';

export type GroupBroadcastMode = 'group' | 'broadcast';

interface GroupBroadcastModalProps {
  mode: GroupBroadcastMode | null;
  users: User[];
  existingBroadcasts: ConversationPreview[];
  onClose: () => void;
  onOpenExisting: (preview: ConversationPreview) => void;
  onCreate: (
    mode: GroupBroadcastMode,
    name: string,
    selectedIds: string[]
  ) => Promise<void>;
}

export function GroupBroadcastModal({
  mode,
  users,
  existingBroadcasts,
  onClose,
  onOpenExisting,
  onCreate,
}: GroupBroadcastModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);

  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
    );
  }, [users, query]);

  if (!mode) return null;

  const isGroup = mode === 'group';
  const minCount = 1;
  const canCreate = selectedIds.length >= minCount && !submitting;

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    if (!canCreate) return;
    setSubmitting(true);
    try {
      await onCreate(mode, name, selectedIds);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={Boolean(mode)}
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
          {/* Header */}
          <View
            style={[styles.header, { borderBottomColor: glass.cardBorder }]}
          >
            <View>
              <Text style={[styles.title, { color: colors.text }]}>
                {isGroup ? 'New Group' : 'Broadcast Lists'}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {selectedIds.length} selected
                {!isGroup && ' • Recipients receive individual messages'}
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

          {/* Existing Broadcast Lists Quick Open */}
          {!isGroup && existingBroadcasts.length > 0 && (
            <View
              style={[
                styles.existingWrap,
                { borderBottomColor: glass.cardBorder },
              ]}
            >
              <Text
                style={[styles.sectionHint, { color: colors.textSecondary }]}
              >
                Saved Broadcast Lists
              </Text>
              <View style={styles.existingChips}>
                {existingBroadcasts.map((item) => (
                  <Pressable
                    key={item.conversation.id}
                    onPress={() => {
                      onClose();
                      onOpenExisting(item);
                    }}
                    style={({ pressed }) => [
                      styles.existingChip,
                      glassWebSubtleBlur,
                      {
                        backgroundColor: glass.pillActiveBg,
                        borderColor: glass.pillActiveBorder,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="megaphone-outline"
                      size={13}
                      color={colors.primary}
                    />
                    <Text
                      numberOfLines={1}
                      style={[styles.existingChipText, { color: colors.primary }]}
                    >
                      {item.peer.displayName}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Name & Search Inputs */}
          <View style={styles.inputsWrap}>
            <View
              style={[
                styles.inputBox,
                glassWebSubtleBlur,
                {
                  backgroundColor: glass.inputBg,
                  borderColor: glass.cardBorder,
                },
              ]}
            >
              <Ionicons
                name={isGroup ? 'people-outline' : 'megaphone-outline'}
                size={17}
                color={colors.primary}
              />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={
                  isGroup
                    ? 'Group name (e.g. Colombo Squad)'
                    : 'Broadcast list name (optional)'
                }
                placeholderTextColor={colors.textMuted}
                style={[styles.textInput, { color: colors.text }]}
              />
            </View>

            <View
              style={[
                styles.inputBox,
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
                placeholder="Search contacts..."
                placeholderTextColor={colors.textMuted}
                style={[styles.textInput, { color: colors.text }]}
              />
            </View>
          </View>

          {/* Contacts Multi-Select List */}
          <FlatList
            data={filteredUsers}
            keyExtractor={(item) => item.id}
            style={styles.list}
            renderItem={({ item }) => {
              const checked = selectedIds.includes(item.id);
              return (
                <Pressable
                  onPress={() => toggleMember(item.id)}
                  style={({ pressed }) => [
                    styles.userRow,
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
                    name={item.displayName}
                    color={item.avatarColor}
                    size={40}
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
                      @{item.username}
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
                  No contacts found
                </Text>
              </View>
            }
          />

          {/* Footer Action */}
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
              onPress={() => void handleSubmit()}
              disabled={!canCreate}
              style={({ pressed }) => [
                styles.createWrap,
                { opacity: !canCreate ? 0.5 : pressed ? 0.85 : 1 },
              ]}
            >
              <LinearGradient
                colors={[colors.peachStart, colors.peachEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.createBtn}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.createText}>
                    {isGroup ? 'Create Group' : 'Create Broadcast'}
                  </Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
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
    maxHeight: '84%',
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
  existingWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  sectionHint: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  existingChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  existingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    maxWidth: '100%',
  },
  existingChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputsWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    outlineStyle: 'none',
  } as object,
  list: {
    flexGrow: 0,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  userText: {
    flex: 1,
    gap: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
  },
  userMeta: {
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
  createWrap: {
    flex: 1.3,
  },
  createBtn: {
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
