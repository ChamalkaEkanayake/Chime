import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BlockUserModal } from '@/components/BlockUserModal';
import { EditProfileModal } from '@/components/EditProfileModal';
import { GoogleAccountModal } from '@/components/GoogleAccountModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { radii, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { DEFAULT_PRIVACY_SETTINGS } from '@/services/mockAuthService';
import type { BackupFrequency, PrivacySettings } from '@/types/chat';
import { formatBackupTimestamp } from '@/utils/formatTime';

const APP_PREFS_KEY = 'chime.mock.app_prefs.v1';

const BACKUP_FREQUENCIES: { value: BackupFrequency; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

interface AppPreferences {
  notificationsEnabled: boolean;
  chimeSoundsEnabled: boolean;
}

const DEFAULT_APP_PREFS: AppPreferences = {
  notificationsEnabled: true,
  chimeSoundsEnabled: true,
};

export default function ProfileScreen() {
  const router = useRouter();
  const { colors, mode, setTheme } = useTheme();
  const { user, updateProfile, updatePrivacy, signOut } = useAuth();
  const {
    backupInfo,
    isBackingUp,
    directoryUsers,
    blockedUserIds,
    connectGoogleAccount,
    disconnectGoogleAccount,
    updateBackupSettings,
    runChatBackup,
    blockUser,
    unblockUser,
  } = useChat();

  const [editOpen, setEditOpen] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULT_APP_PREFS);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(APP_PREFS_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as Partial<AppPreferences>;
        setPrefs({
          notificationsEnabled:
            parsed.notificationsEnabled ?? DEFAULT_APP_PREFS.notificationsEnabled,
          chimeSoundsEnabled:
            parsed.chimeSoundsEnabled ?? DEFAULT_APP_PREFS.chimeSoundsEnabled,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!user) return null;

  const privacy: PrivacySettings = {
    ...DEFAULT_PRIVACY_SETTINGS,
    ...user.privacy,
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleTogglePrivacy = async (
    key: keyof PrivacySettings,
    value: boolean
  ) => {
    await updatePrivacy({
      ...privacy,
      [key]: value,
    });
  };

  const handleTogglePref = (key: keyof AppPreferences, value: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      AsyncStorage.setItem(APP_PREFS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const handleBackupNow = async () => {
    if (!backupInfo?.googleAccountEmail) {
      setGoogleModalOpen(true);
      return;
    }
    setBackupNotice(null);
    const result = await runChatBackup();
    setBackupNotice(
      `Backed up ${result.messageCount} messages (${result.sizeLabel}) to ${result.googleAccountEmail}.`
    );
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.topBarLeft}>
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
            Profile & Settings
          </Text>
        </View>
        <ThemeToggle compact />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Profile Summary Card */}
          <View
            style={[
              styles.card,
              styles.profileCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.profileMain}>
              <Avatar
                name={user.displayName}
                color={user.avatarColor}
                size={72}
                isOnline={privacy.showOnlineStatus}
              />
              <View style={styles.profileMeta}>
                <Text style={[styles.displayName, { color: colors.text }]}>
                  {user.displayName}
                </Text>
                <Text style={[styles.username, { color: colors.primary }]}>
                  @{user.username}
                </Text>
                <Text style={[styles.email, { color: colors.textSecondary }]}>
                  {user.email}
                </Text>
                {!!user.bio && (
                  <Text style={[styles.bio, { color: colors.textSecondary }]}>
                    {user.bio}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.profileFooter}>
              <View
                style={[
                  styles.statusChip,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <Ionicons
                  name={privacy.showLastSeen ? 'eye-outline' : 'eye-off-outline'}
                  size={14}
                  color={colors.primary}
                />
                <Text style={[styles.statusChipText, { color: colors.primary }]}>
                  {privacy.showLastSeen
                    ? 'Last seen visible'
                    : 'Last seen hidden'}
                </Text>
              </View>

              <Pressable
                onPress={() => setEditOpen(true)}
                style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
              >
                <LinearGradient
                  colors={[colors.peachStart, colors.peachEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.editBtn}
                >
                  <Ionicons name="pencil" size={15} color="#FFFFFF" />
                  <Text style={styles.editBtnText}>Edit Profile</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>

          {/* Privacy Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              PRIVACY
            </Text>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <SettingToggleRow
                icon="time-outline"
                title="Show Last Seen Time"
                description="Let contacts see when you were last active on Chime"
                value={privacy.showLastSeen}
                onValueChange={(v) => void handleTogglePrivacy('showLastSeen', v)}
              />
              <Divider />
              <SettingToggleRow
                icon="radio-button-on-outline"
                title="Show Online Status"
                description="Display your green active dot when you are using Chime"
                value={privacy.showOnlineStatus}
                onValueChange={(v) =>
                  void handleTogglePrivacy('showOnlineStatus', v)
                }
              />
              <Divider />
              <SettingToggleRow
                icon="checkmark-done-outline"
                title="Read Receipts"
                description="Show when messages have been read in 1-on-1 chats"
                value={privacy.readReceipts}
                onValueChange={(v) => void handleTogglePrivacy('readReceipts', v)}
              />
              <Divider />

              {/* Blocked Users Header + List */}
              <View style={styles.blockedHeaderRow}>
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.rowIconWrap,
                      { backgroundColor: colors.dangerSoft },
                    ]}
                  >
                    <Ionicons
                      name="ban-outline"
                      size={18}
                      color={colors.danger}
                    />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      Blocked Users
                    </Text>
                    <Text
                      style={[
                        styles.rowDescription,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {blockedUserIds.length === 0
                        ? 'No blocked contacts'
                        : `${blockedUserIds.length} blocked ${blockedUserIds.length === 1 ? 'contact' : 'contacts'}`}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => setBlockModalOpen(true)}
                  style={({ pressed }) => [
                    styles.blockAddBtn,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.border,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons name="add" size={15} color={colors.primary} />
                  <Text style={[styles.blockAddText, { color: colors.primary }]}>
                    Block
                  </Text>
                </Pressable>
              </View>

              {blockedUserIds.length > 0 && (
                <View
                  style={[
                    styles.blockedListWrap,
                    { borderTopColor: colors.divider },
                  ]}
                >
                  {directoryUsers
                    .filter((u) => blockedUserIds.includes(u.id))
                    .map((blocked) => (
                      <View
                        key={blocked.id}
                        style={[
                          styles.blockedUserRow,
                          { borderBottomColor: colors.divider },
                        ]}
                      >
                        <Avatar
                          name={blocked.displayName}
                          color={blocked.avatarColor}
                          size={36}
                        />
                        <View style={styles.blockedUserMeta}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.blockedUserName,
                              { color: colors.text },
                            ]}
                          >
                            {blocked.displayName}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.blockedUserHandle,
                              { color: colors.textSecondary },
                            ]}
                          >
                            @{blocked.username}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => void unblockUser(blocked.id)}
                          style={({ pressed }) => [
                            styles.unblockChip,
                            {
                              backgroundColor: colors.surfaceMuted,
                              borderColor: colors.border,
                              opacity: pressed ? 0.75 : 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.unblockChipText,
                              { color: colors.primary },
                            ]}
                          >
                            Unblock
                          </Text>
                        </Pressable>
                      </View>
                    ))}
                </View>
              )}
            </View>
          </View>

          {/* Appearance Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              APPEARANCE
            </Text>
            <View
              style={[
                styles.card,
                styles.appearanceCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.appearanceHint, { color: colors.textSecondary }]}>
                Choose your Chime Peach theme mode
              </Text>
              <View style={styles.themeGrid}>
                <Pressable
                  onPress={() => setTheme('light')}
                  style={[
                    styles.themeOption,
                    {
                      backgroundColor: '#FFFDFB',
                      borderColor:
                        mode === 'light' ? colors.primary : colors.border,
                      borderWidth: mode === 'light' ? 2 : 1,
                    },
                  ]}
                >
                  <View style={styles.themePreviewRow}>
                    <View
                      style={[styles.themeDot, { backgroundColor: '#FA7A58' }]}
                    />
                    <Ionicons name="sunny" size={18} color="#3B211A" />
                  </View>
                  <Text style={[styles.themeOptionTitle, { color: '#3B211A' }]}>
                    Light Peach
                  </Text>
                  <Text style={[styles.themeOptionSub, { color: '#735850' }]}>
                    Warm cream canvas
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setTheme('dark')}
                  style={[
                    styles.themeOption,
                    {
                      backgroundColor: '#1D1715',
                      borderColor:
                        mode === 'dark' ? colors.primary : colors.border,
                      borderWidth: mode === 'dark' ? 2 : 1,
                    },
                  ]}
                >
                  <View style={styles.themePreviewRow}>
                    <View
                      style={[styles.themeDot, { backgroundColor: '#F08364' }]}
                    />
                    <Ionicons name="moon" size={18} color="#FAF2ED" />
                  </View>
                  <Text style={[styles.themeOptionTitle, { color: '#FAF2ED' }]}>
                    Dark Espresso
                  </Text>
                  <Text style={[styles.themeOptionSub, { color: '#C8B4AC' }]}>
                    Cozy night palette
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Chat Backup (Google Account) Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              CHAT BACKUP
            </Text>
            <View
              style={[
                styles.card,
                styles.backupCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* Google Account Link Row */}
              <Pressable
                onPress={() => setGoogleModalOpen(true)}
                style={({ pressed }) => [
                  styles.googleAccountRow,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Ionicons
                    name="logo-google"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.backupMeta}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    Google Account
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.rowDescription,
                      {
                        color: backupInfo?.googleAccountEmail
                          ? colors.primary
                          : colors.textSecondary,
                        fontWeight: backupInfo?.googleAccountEmail
                          ? '600'
                          : '400',
                      },
                    ]}
                  >
                    {backupInfo?.googleAccountEmail
                      ? backupInfo.googleAccountEmail
                      : 'Not connected • Tap to link Google account'}
                  </Text>
                </View>
                <Text style={[styles.changeLabel, { color: colors.primary }]}>
                  {backupInfo?.googleAccountEmail ? 'Change' : 'Connect'}
                </Text>
              </Pressable>

              {/* Last Backup Info */}
              <View style={styles.backupSummary}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  Google Drive Backup
                </Text>
                <Text
                  style={[
                    styles.rowDescription,
                    { color: colors.textSecondary },
                  ]}
                >
                  Last backup:{' '}
                  {formatBackupTimestamp(backupInfo?.lastBackupAt ?? null)}
                </Text>
              </View>

              <View
                style={[
                  styles.backupStats,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: colors.text }]}>
                    {backupInfo?.conversationCount ?? 0}
                  </Text>
                  <Text
                    style={[styles.statLabel, { color: colors.textSecondary }]}
                  >
                    Chats
                  </Text>
                </View>
                <View
                  style={[
                    styles.statDivider,
                    { backgroundColor: colors.border },
                  ]}
                />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: colors.text }]}>
                    {backupInfo?.messageCount ?? 0}
                  </Text>
                  <Text
                    style={[styles.statLabel, { color: colors.textSecondary }]}
                  >
                    Messages
                  </Text>
                </View>
                <View
                  style={[
                    styles.statDivider,
                    { backgroundColor: colors.border },
                  ]}
                />
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: colors.text }]}>
                    {backupInfo?.sizeLabel ?? '0 B'}
                  </Text>
                  <Text
                    style={[styles.statLabel, { color: colors.textSecondary }]}
                  >
                    Size
                  </Text>
                </View>
              </View>

              {backupNotice && (
                <View
                  style={[
                    styles.noticeBanner,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.noticeText, { color: colors.primary }]}
                  >
                    {backupNotice}
                  </Text>
                </View>
              )}

              <Pressable
                onPress={() => void handleBackupNow()}
                disabled={isBackingUp}
                style={({ pressed }) => [
                  styles.backupBtnWrap,
                  { opacity: isBackingUp || pressed ? 0.85 : 1 },
                ]}
              >
                <LinearGradient
                  colors={[colors.peachStart, colors.peachEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.backupBtn}
                >
                  {isBackingUp ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons
                        name="cloud-upload-outline"
                        size={17}
                        color="#FFFFFF"
                      />
                      <Text style={styles.backupBtnText}>
                        {backupInfo?.googleAccountEmail
                          ? 'Back Up to Google Account'
                          : 'Connect Google Account to Back Up'}
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </Pressable>

              {/* Frequency Selector */}
              <View style={styles.frequencyBlock}>
                <Text
                  style={[
                    styles.frequencyLabel,
                    { color: colors.textSecondary },
                  ]}
                >
                  Auto-backup to Google Drive
                </Text>
                <View style={styles.frequencyRow}>
                  {BACKUP_FREQUENCIES.map((opt) => {
                    const active =
                      (backupInfo?.frequency ?? 'weekly') === opt.value;
                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() =>
                          void updateBackupSettings({ frequency: opt.value })
                        }
                        style={[
                          styles.frequencyChip,
                          {
                            backgroundColor: active
                              ? colors.primarySoft
                              : colors.surfaceMuted,
                            borderColor: active
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.frequencyChipText,
                            {
                              color: active
                                ? colors.primary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.wifiRow}>
                <View style={styles.rowText}>
                  <Text style={[styles.wifiTitle, { color: colors.text }]}>
                    Back up using Wi-Fi only
                  </Text>
                  <Text
                    style={[
                      styles.rowDescription,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Avoid using mobile data for chat backups
                  </Text>
                </View>
                <Switch
                  value={backupInfo?.wifiOnly ?? true}
                  onValueChange={(wifiOnly) =>
                    void updateBackupSettings({ wifiOnly })
                  }
                  trackColor={{ false: colors.border, true: colors.peachEnd }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </View>

          {/* Notifications & Preferences Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              NOTIFICATIONS & PREFERENCES
            </Text>
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <SettingToggleRow
                icon="notifications-outline"
                title="Message Notifications"
                description="Show alerts for incoming 1-on-1 messages"
                value={prefs.notificationsEnabled}
                onValueChange={(v) =>
                  handleTogglePref('notificationsEnabled', v)
                }
              />
              <Divider />
              <SettingToggleRow
                icon="musical-notes-outline"
                title="Chime Sound Effects"
                description="Play subtle chime tone on sent & received messages"
                value={prefs.chimeSoundsEnabled}
                onValueChange={(v) => handleTogglePref('chimeSoundsEnabled', v)}
              />
              <Divider />
              <View style={styles.infoRow}>
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.rowIconWrap,
                      { backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    <Ionicons
                      name="information-circle-outline"
                      size={18}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, { color: colors.text }]}>
                      Chime Mobile & Web
                    </Text>
                    <Text
                      style={[
                        styles.rowDescription,
                        { color: colors.textSecondary },
                      ]}
                    >
                      v1.0.0 • Phase 1 Local Preview (Google Drive & Supabase
                      sync in Phase 2)
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Sign Out */}
          <Pressable
            onPress={() => void handleSignOut()}
            style={({ pressed }) => [
              styles.signOutBtn,
              {
                backgroundColor: colors.dangerSoft,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={[styles.signOutText, { color: colors.danger }]}>
              Sign Out of @{user.username}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <EditProfileModal
        key={`${user.id}-${editOpen ? 'open' : 'closed'}`}
        visible={editOpen}
        user={user}
        onClose={() => setEditOpen(false)}
        onSave={async (input) => {
          await updateProfile(input);
        }}
      />

      <GoogleAccountModal
        key={`${backupInfo?.googleAccountEmail ?? 'none'}-${googleModalOpen ? 'open' : 'closed'}`}
        visible={googleModalOpen}
        currentGoogleEmail={backupInfo?.googleAccountEmail ?? null}
        suggestedUsername={user.username}
        onClose={() => setGoogleModalOpen(false)}
        onConnect={async (googleEmail) => {
          await connectGoogleAccount(googleEmail);
          setBackupNotice(`Connected Google account: ${googleEmail}`);
        }}
        onDisconnect={async () => {
          await disconnectGoogleAccount();
          setBackupNotice('Disconnected Google account.');
        }}
      />

      <BlockUserModal
        visible={blockModalOpen}
        users={directoryUsers}
        blockedUserIds={blockedUserIds}
        onClose={() => setBlockModalOpen(false)}
        onBlockUser={(peerId) => {
          void blockUser(peerId);
        }}
      />
    </SafeAreaView>
  );
}

interface SettingToggleRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

function SettingToggleRow({
  icon,
  title,
  description,
  value,
  onValueChange,
}: SettingToggleRowProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.settingRow}>
      <View style={styles.rowLeft}>
        <View
          style={[
            styles.rowIconWrap,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <Ionicons name={icon} size={18} color={colors.primary} />
        </View>
        <View style={styles.rowText}>
          <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
          <Text
            style={[styles.rowDescription, { color: colors.textSecondary }]}
          >
            {description}
          </Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.peachEnd }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function Divider() {
  const { colors } = useTheme();
  return (
    <View style={[styles.divider, { backgroundColor: colors.divider }]} />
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
  topBarLeft: {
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
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 700,
    gap: spacing.lg,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  profileCard: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  profileMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  profileMeta: {
    flex: 1,
    gap: 3,
  },
  displayName: {
    fontSize: 20,
    fontWeight: '800',
  },
  username: {
    fontSize: 14,
    fontWeight: '700',
  },
  email: {
    fontSize: 13,
  },
  bio: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  profileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.full,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radii.full,
  },
  editBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginLeft: spacing.xs,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    gap: spacing.md,
  },
  infoRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowIconWrap: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  rowDescription: {
    fontSize: 12,
    lineHeight: 17,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
  },
  appearanceCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  appearanceHint: {
    fontSize: 13,
    fontWeight: '500',
  },
  themeGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  themeOption: {
    flex: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: 4,
  },
  themePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  themeDot: {
    width: 16,
    height: 16,
    borderRadius: radii.full,
  },
  themeOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  themeOptionSub: {
    fontSize: 12,
  },
  backupCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  googleAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupMeta: {
    flex: 1,
    gap: 2,
  },
  changeLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  backupSummary: {
    gap: 2,
  },
  backupStats: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  backupBtnWrap: {
    width: '100%',
  },
  backupBtn: {
    height: 46,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  backupBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  frequencyBlock: {
    gap: spacing.sm,
  },
  frequencyLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  frequencyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  frequencyChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  frequencyChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  wifiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  wifiTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 48,
    borderRadius: radii.lg,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
  },
  blockedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    gap: spacing.md,
  },
  blockAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  blockAddText: {
    fontSize: 12,
    fontWeight: '700',
  },
  blockedListWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  blockedUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  blockedUserMeta: {
    flex: 1,
    gap: 1,
  },
  blockedUserName: {
    fontSize: 14,
    fontWeight: '700',
  },
  blockedUserHandle: {
    fontSize: 12,
  },
  unblockChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  unblockChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
