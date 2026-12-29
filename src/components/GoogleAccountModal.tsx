import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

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

interface GoogleAccountModalProps {
  visible: boolean;
  currentGoogleEmail: string | null;
  suggestedUsername: string;
  onClose: () => void;
  onConnect: (email: string) => Promise<void>;
  onDisconnect?: () => Promise<void>;
}

export function GoogleAccountModal({
  visible,
  currentGoogleEmail,
  suggestedUsername,
  onClose,
  onConnect,
  onDisconnect,
}: GoogleAccountModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);
  const suggestedGmail = `${suggestedUsername}@gmail.com`;

  const [email, setEmail] = useState(currentGoogleEmail ?? suggestedGmail);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleConnect = async () => {
    setError(null);
    setSaving(true);
    try {
      await onConnect(email);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to connect Google account.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    if (!onDisconnect) return;
    setSaving(true);
    try {
      await onDisconnect();
      onClose();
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
            style={[styles.header, { borderBottomColor: glass.cardBorder }]}
          >
            <View style={styles.titleRow}>
              <Ionicons name="logo-google" size={20} color={colors.primary} />
              <Text style={[styles.title, { color: colors.text }]}>
                Google Account Backup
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

          <View style={styles.body}>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Choose the Google account where Chime should back up your chat
              history (Google Drive).
            </Text>

            {error && (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.dangerSoft },
                ]}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={17}
                  color={colors.danger}
                />
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {error}
                </Text>
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Google Email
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
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={colors.textMuted}
                />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="yourname@gmail.com"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoCorrect={false}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>

            <Pressable
              onPress={() => {
                setEmail(suggestedGmail);
                setError(null);
              }}
              style={({ pressed }) => [
                styles.suggestionChip,
                glassWebSubtleBlur,
                {
                  backgroundColor: glass.pillActiveBg,
                  borderColor: glass.pillActiveBorder,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons
                name="person-circle-outline"
                size={16}
                color={colors.primary}
              />
              <Text style={[styles.suggestionText, { color: colors.primary }]}>
                Use {suggestedGmail}
              </Text>
            </Pressable>

            <Text style={[styles.phaseNote, { color: colors.textMuted }]}>
              Phase 1 simulates Google Account linking locally. Live Google
              Drive OAuth sync will be added in Phase 2.
            </Text>
          </View>

          <View style={[styles.footer, { borderTopColor: glass.cardBorder }]}>
            {currentGoogleEmail && onDisconnect ? (
              <Pressable
                onPress={() => void handleDisconnect()}
                disabled={saving}
                style={({ pressed }) => [
                  styles.disconnectBtn,
                  {
                    backgroundColor: colors.dangerSoft,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[styles.disconnectText, { color: colors.danger }]}>
                  Disconnect
                </Text>
              </Pressable>
            ) : (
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
            )}

            <Pressable
              onPress={() => void handleConnect()}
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
                  <Text style={styles.saveText}>
                    {currentGoogleEmail ? 'Update Account' : 'Connect'}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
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
  input: {
    flex: 1,
    fontSize: 15,
    outlineStyle: 'none',
  } as object,
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  phaseNote: {
    fontSize: 11,
    lineHeight: 16,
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
  disconnectBtn: {
    flex: 1,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disconnectText: {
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
