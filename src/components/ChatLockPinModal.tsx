import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { type ComponentRef, useRef, useState } from 'react';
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

export type ChatLockPinMode = 'lock' | 'unlock';

interface ChatLockPinModalProps {
  visible: boolean;
  mode: ChatLockPinMode;
  hasExistingPin: boolean;
  targetName?: string;
  onClose: () => void;
  onSubmitPin: (pin: string) => Promise<void>;
}

export function ChatLockPinModal({
  visible,
  mode,
  hasExistingPin,
  targetName,
  onClose,
  onSubmitPin,
}: ChatLockPinModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);

  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  if (!visible) return null;

  const isLockMode = mode === 'lock';
  const titleText = isLockMode
    ? hasExistingPin
      ? 'Enter PIN to Lock Chat'
      : 'Set 4-Digit Chat PIN'
    : 'Unlock Locked Chats';

  const subtitleText = isLockMode
    ? targetName
      ? hasExistingPin
        ? `Enter your 4-digit PIN to lock ${targetName} and move it to Privacy.`
        : `Create a 4-digit PIN to lock ${targetName} and move it to Privacy → Locked Chats.`
      : 'Create a 4-digit PIN to lock this chat.'
    : 'Enter your 4-digit PIN to view and open your locked chats.';

  const handlePinChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 4);
    setPin(digitsOnly);
    if (error) setError(null);
  };

  const handleConfirm = async () => {
    if (pin.length !== 4) {
      setError('Please enter a 4-digit PIN.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmitPin(pin);
      setPin('');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to verify 4-digit PIN.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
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
          onPress={() => inputRef.current?.focus()}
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
            <View
              style={[
                styles.lockBadge,
                { backgroundColor: glass.pillActiveBg },
              ]}
            >
              <Ionicons name="lock-closed" size={20} color={colors.primary} />
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.copyBlock}>
            <Text style={[styles.title, { color: colors.text }]}>
              {titleText}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitleText}
            </Text>
          </View>

          {/* 4-Digit Visual PIN Boxes + Masked TextInput */}
          <Pressable
            onPress={() => inputRef.current?.focus()}
            style={styles.pinBoxesRow}
          >
            {[0, 1, 2, 3].map((slot) => {
              const filled = slot < pin.length;
              const focusedSlot = slot === pin.length;
              return (
                <View
                  key={slot}
                  style={[
                    styles.pinBox,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: filled
                        ? glass.pillActiveBg
                        : glass.inputBg,
                      borderColor:
                        focusedSlot || filled
                          ? glass.pillActiveBorder
                          : glass.cardBorder,
                    },
                  ]}
                >
                  {filled ? (
                    <View
                      style={[
                        styles.pinDot,
                        { backgroundColor: colors.primary },
                      ]}
                    />
                  ) : null}
                </View>
              );
            })}

            <TextInput
              ref={inputRef}
              value={pin}
              onChangeText={handlePinChange}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              autoFocus
              onSubmitEditing={() => void handleConfirm()}
              accessibilityLabel="4-digit PIN input"
              style={styles.hiddenInput}
            />
          </Pressable>

          {error && (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft },
              ]}
            >
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={colors.danger}
              />
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {error}
              </Text>
            </View>
          )}

          {/* Actions */}
          <View style={styles.actionsRow}>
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
              onPress={() => void handleConfirm()}
              disabled={pin.length !== 4 || submitting}
              style={({ pressed }) => [
                styles.confirmWrap,
                {
                  opacity:
                    pin.length !== 4 || submitting ? 0.52 : pressed ? 0.85 : 1,
                },
              ]}
            >
              <LinearGradient
                colors={[colors.peachStart, colors.peachEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.confirmBtn}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmText}>
                    {isLockMode ? 'Lock Chat' : 'Unlock'}
                  </Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>

          {/* Small PIN Reminder Notice */}
          <View
            style={[
              styles.noticeRow,
              {
                backgroundColor: glass.elevatedBg,
                borderColor: glass.cardBorder,
              },
            ]}
          >
            <Ionicons
              name="information-circle-outline"
              size={15}
              color={colors.primary}
            />
            <Text style={[styles.noticeText, { color: colors.textSecondary }]}>
              Please remember this 4-digit PIN carefully. You will need it to
              open Locked Chats in Privacy.
            </Text>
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
    maxWidth: 380,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockBadge: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBlock: {
    gap: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  pinBoxesRow: {
    position: 'relative',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  pinBox: {
    flex: 1,
    height: 54,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: {
    width: 12,
    height: 12,
    borderRadius: radii.full,
  },
  hiddenInput: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    opacity: 0.01,
    fontSize: 20,
    outlineStyle: 'none',
  } as object,
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  confirmWrap: {
    flex: 1.2,
  },
  confirmBtn: {
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
});
