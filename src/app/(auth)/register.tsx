import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/BrandLogo';
import { LiquidBackdrop } from '@/components/LiquidBackdrop';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  getGlassTokens,
  glassShadow,
  glassWebBlur,
  glassWebSubtleBlur,
  radii,
  spacing,
} from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleUsernameChange = (value: string) => {
    const cleaned = value.replace(/^@+/, '').replace(/\s+/g, '').toLowerCase();
    setUsername(cleaned);
  };

  const handleSignUp = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signUp({
        displayName,
        username,
        email,
        password,
      });
      router.replace('/');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create your account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <LiquidBackdrop />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBar}>
            <ThemeToggle />
          </View>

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
            <View style={styles.brandBlock}>
              <BrandLogo size={70} />
              <Text style={[styles.title, { color: colors.text }]}>
                Create Chime Account
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Pick your display name & @username to start chatting
              </Text>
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

            <View style={styles.form}>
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
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={colors.textMuted}
                  />
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Chamalka Perera"
                    placeholderTextColor={colors.textMuted}
                    autoComplete="name"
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
                    placeholder="chamalka_p"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[styles.input, { color: colors.text }]}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Email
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
                    placeholder="chamalka@example.com"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                    style={[styles.input, { color: colors.text }]}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Password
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
                    name="lock-closed-outline"
                    size={18}
                    color={colors.textMuted}
                  />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="At least 6 characters"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showPassword}
                    onSubmitEditing={handleSignUp}
                    style={[styles.input, { color: colors.text }]}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={handleSignUp}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.submitWrap,
                  { opacity: submitting || pressed ? 0.85 : 1 },
                ]}
              >
                <LinearGradient
                  colors={[colors.peachStart, colors.peachEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.submitButton}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitText}>Create Account</Text>
                  )}
                </LinearGradient>
              </Pressable>
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: colors.textSecondary }]}>
                Already have an account?
              </Text>
              <Link href="/login" asChild>
                <Pressable>
                  <Text style={[styles.footerLink, { color: colors.primary }]}>
                    Sign In
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  topBar: {
    width: '100%',
    maxWidth: 440,
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  brandBlock: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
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
  form: {
    gap: spacing.md,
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
  atPrefix: {
    fontSize: 16,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    fontSize: 15,
    outlineStyle: 'none',
  } as object,
  submitWrap: {
    marginTop: spacing.xs,
  },
  submitButton: {
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
  },
});
