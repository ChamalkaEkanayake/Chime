import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Avatar } from '@/components/Avatar';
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
import { useTheme } from '@/context/ThemeContext';
import { AVATAR_PALETTE } from '@/services/mockData';
import type { ProfileUpdateInput, User } from '@/types/chat';
import { prepareAvatarUriOnWeb } from '@/utils/bakeImageWeb';

interface EditProfileModalProps {
  visible: boolean;
  user: User;
  onClose: () => void;
  onSave: (input: ProfileUpdateInput) => Promise<void>;
}

export function EditProfileModal({
  visible,
  user,
  onClose,
  onSave,
}: EditProfileModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio ?? '');
  const [avatarColor, setAvatarColor] = useState(user.avatarColor);
  const [avatarUri, setAvatarUri] = useState<string | null>(
    user.avatarUri ?? null
  );
  const [webCameraOpen, setWebCameraOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleUsernameChange = (value: string) => {
    setUsername(value.replace(/^@+/, '').replace(/\s+/g, '').toLowerCase());
  };

  const handlePickAvatarPhoto = async () => {
    if (Platform.OS !== 'web') {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Please allow photo library access to choose a profile picture.'
        );
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    const asset = result.assets?.[0];
    if (!result.canceled && asset?.uri) {
      const finalUri =
        Platform.OS === 'web'
          ? await prepareAvatarUriOnWeb(asset.uri)
          : asset.uri;
      setAvatarUri(finalUri);
    }
  };

  const handleTakeAvatarPhoto = async () => {
    if (Platform.OS === 'web') {
      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices &&
        typeof navigator.mediaDevices.getUserMedia === 'function'
      ) {
        setWebCameraOpen(true);
        return;
      }
    } else {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Camera permission required',
          'Please allow camera access to take a profile picture.'
        );
        return;
      }
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    const asset = result.assets?.[0];
    if (!result.canceled && asset?.uri) {
      const finalUri =
        Platform.OS === 'web'
          ? await prepareAvatarUriOnWeb(asset.uri)
          : asset.uri;
      setAvatarUri(finalUri);
    }
  };

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      await onSave({
        displayName,
        username,
        bio,
        avatarColor,
        avatarUri,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update profile.'
      );
    } finally {
      setSaving(false);
    }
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
          <View
            style={[
              styles.header,
              { borderBottomColor: glass.cardBorder },
            ]}
          >
            <Text style={[styles.title, { color: colors.text }]}>
              Edit Profile
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.avatarPreview}>
              <Pressable
                onPress={() => void handlePickAvatarPhoto()}
                accessibilityRole="button"
                accessibilityLabel="Change profile picture"
                style={({ pressed }) => [
                  styles.avatarTapWrap,
                  { opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Avatar
                  name={displayName || user.displayName}
                  color={avatarColor}
                  imageUri={avatarUri ?? undefined}
                  size={86}
                />
                <View
                  style={[
                    styles.avatarBadge,
                    {
                      backgroundColor: colors.primary,
                      borderColor: colors.surface,
                    },
                  ]}
                >
                  <Ionicons name="camera" size={14} color="#FFFFFF" />
                </View>
              </Pressable>

              <View style={styles.photoActionsRow}>
                <Pressable
                  onPress={() => void handlePickAvatarPhoto()}
                  style={({ pressed }) => [
                    styles.photoActionPill,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.pillActiveBg,
                      borderColor: glass.pillActiveBorder,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="images-outline"
                    size={14}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.photoActionText, { color: colors.primary }]}
                  >
                    {avatarUri ? 'Change Photo' : 'Add Photo'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleTakeAvatarPhoto()}
                  style={({ pressed }) => [
                    styles.photoActionPill,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.pillBg,
                      borderColor: glass.cardBorder,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="camera-outline"
                    size={14}
                    color={colors.text}
                  />
                  <Text style={[styles.photoActionText, { color: colors.text }]}>
                    Camera
                  </Text>
                </Pressable>

                {avatarUri && (
                  <Pressable
                    onPress={() => setAvatarUri(null)}
                    style={({ pressed }) => [
                      styles.photoActionPill,
                      {
                        backgroundColor: colors.dangerSoft,
                        borderColor: 'transparent',
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={14}
                      color={colors.danger}
                    />
                    <Text
                      style={[styles.photoActionText, { color: colors.danger }]}
                    >
                      Remove
                    </Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.paletteRow}>
                {AVATAR_PALETTE.map((swatch) => {
                  const selected = swatch === avatarColor;
                  return (
                    <Pressable
                      key={swatch}
                      onPress={() => setAvatarColor(swatch)}
                      accessibilityRole="button"
                      accessibilityLabel={`Select avatar color ${swatch}`}
                      style={[
                        styles.swatch,
                        {
                          backgroundColor: swatch,
                          borderColor: selected ? colors.text : 'transparent',
                        },
                      ]}
                    >
                      {selected && (
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {error && (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.dangerSoft },
                ]}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={colors.danger}
                />
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {error}
                </Text>
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Display Name
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  glassWebSubtleBlur,
                  {
                    backgroundColor: glass.inputBg,
                    borderColor: glass.cardBorder,
                  },
                ]}
              >
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Your display name"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Username
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  glassWebSubtleBlur,
                  {
                    backgroundColor: glass.inputBg,
                    borderColor: glass.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.atPrefix, { color: colors.primary }]}>
                  @
                </Text>
                <TextInput
                  value={username}
                  onChangeText={handleUsernameChange}
                  placeholder="username"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Bio / About
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  styles.bioWrap,
                  glassWebSubtleBlur,
                  {
                    backgroundColor: glass.inputBg,
                    borderColor: glass.cardBorder,
                  },
                ]}
              >
                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Tell friends a little about you..."
                  placeholderTextColor={colors.textMuted}
                  multiline
                  maxLength={140}
                  style={[styles.input, styles.bioInput, { color: colors.text }]}
                />
              </View>
            </View>
          </ScrollView>

          <View
            style={[
              styles.footer,
              { borderTopColor: glass.cardBorder },
            ]}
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
              onPress={handleSave}
              disabled={saving}
              style={({ pressed }) => [
                styles.saveWrap,
                { opacity: saving || pressed ? 0.85 : 1 },
              ]}
            >
              <LinearGradient
                colors={[colors.peachStart, colors.peachEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.saveBtn}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Save Changes</Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
      <WebCameraModal
        visible={webCameraOpen}
        onClose={() => setWebCameraOpen(false)}
        onCapture={(capturedDraft) => {
          void prepareAvatarUriOnWeb(capturedDraft.uri).then(setAvatarUri);
        }}
        onFallbackPicker={() => {
          void handlePickAvatarPhoto();
        }}
      />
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
    maxWidth: 460,
    maxHeight: '88%',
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
    fontSize: 18,
    fontWeight: '800',
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  avatarPreview: {
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  avatarTapWrap: {
    position: 'relative',
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: radii.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  photoActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  photoActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  paletteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: radii.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    height: 46,
  },
  bioWrap: {
    height: 84,
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  atPrefix: {
    fontSize: 16,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    fontSize: 15,
    outlineStyle: 'none',
  } as object,
  bioInput: {
    height: '100%',
    textAlignVertical: 'top',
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
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
  },
  saveWrap: {
    flex: 1,
  },
  saveBtn: {
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
