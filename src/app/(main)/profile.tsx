import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, {
  type ComponentRef,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BlockUserModal } from '@/components/BlockUserModal';
import { ChatLockPinModal } from '@/components/ChatLockPinModal';
import { ChatWallpaper } from '@/components/ChatWallpaper';
import { EditProfileModal } from '@/components/EditProfileModal';
import { GoogleAccountModal } from '@/components/GoogleAccountModal';
import { LiquidBackdrop } from '@/components/LiquidBackdrop';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  CHAT_WALLPAPERS,
  getGlassTokens,
  radii,
  spacing,
  type WallpaperDimLevel,
} from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import { useTheme } from '@/context/ThemeContext';
import { DEFAULT_PRIVACY_SETTINGS } from '@/services/mockAuthService';
import type { BackupFrequency, PrivacySettings } from '@/types/chat';
import { prepareWallpaperUriOnWeb } from '@/utils/bakeImageWeb';
import { formatBackupTimestamp } from '@/utils/formatTime';

const APP_PREFS_KEY = 'chime.mock.app_prefs.v1';
const DESKTOP_BREAKPOINT = 820;

type ProfileSectionId =
  | 'account'
  | 'privacy'
  | 'appearance'
  | 'backup'
  | 'preferences';

interface SectionMeta {
  id: ProfileSectionId;
  label: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const PROFILE_SECTIONS: SectionMeta[] = [
  {
    id: 'account',
    label: 'Account',
    title: 'Account Overview',
    subtitle: 'Manage your public identity, bio, and saved messages.',
    icon: 'person-outline',
  },
  {
    id: 'privacy',
    label: 'Privacy',
    title: 'Privacy & Safety',
    subtitle: 'Control visibility, read receipts, and blocked contacts.',
    icon: 'shield-checkmark-outline',
  },
  {
    id: 'appearance',
    label: 'Appearance',
    title: 'Appearance & Wallpapers',
    subtitle: 'Personalize your theme mode and chat canvas background.',
    icon: 'color-palette-outline',
  },
  {
    id: 'backup',
    label: 'Cloud Backup',
    title: 'Google Account Backup',
    subtitle: 'Configure automated Google Drive chat backup preferences.',
    icon: 'cloud-upload-outline',
  },
  {
    id: 'preferences',
    label: 'Preferences',
    title: 'Notifications & Workspace',
    subtitle: 'Adjust alerts, sound feedback, and session controls.',
    icon: 'options-outline',
  },
];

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
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const {
    colors,
    isDark,
    mode,
    setTheme,
    wallpaper,
    customWallpapers,
    wallpaperDim,
    setWallpaper,
    addCustomWallpaper,
    removeCustomWallpaper,
    setWallpaperDim,
  } = useTheme();
  const glass = getGlassTokens(isDark);
  const webGlassBlur =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(22px) saturate(165%)',
          WebkitBackdropFilter: 'blur(22px) saturate(165%)',
        } as object)
      : undefined;
  const webSubtleBlur =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(14px) saturate(150%)',
          WebkitBackdropFilter: 'blur(14px) saturate(150%)',
        } as object)
      : undefined;
  const glassCardStyle = [
    styles.card,
    styles.glassElevation,
    webGlassBlur,
    {
      backgroundColor: glass.cardBg,
      borderColor: glass.cardBorder,
    },
  ];
  const { user, updateProfile, updatePrivacy, signOut } = useAuth();
  const {
    conversations,
    backupInfo,
    isBackingUp,
    directoryUsers,
    blockedUserIds,
    hasChatLockPin,
    starredMessages,
    connectGoogleAccount,
    disconnectGoogleAccount,
    updateBackupSettings,
    runChatBackup,
    unlockConversation,
    verifyChatLockPin,
    blockUser,
    unblockUser,
  } = useChat();

  const [activeTab, setActiveTab] = useState<ProfileSectionId>('account');
  const [editOpen, setEditOpen] = useState(false);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [lockedSectionUnlocked, setLockedSectionUnlocked] = useState(false);
  const [unlockPinModalOpen, setUnlockPinModalOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [importingWallpaper, setImportingWallpaper] = useState(false);
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULT_APP_PREFS);
  const mobileTabsRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const tabItemOffsetsRef = useRef<
    Record<string, { x: number; width: number }>
  >({});
  const tabsMetricsRef = useRef({
    x: 0,
    viewportWidth: 0,
    contentWidth: 0,
  });

  const scrollMobileTabsBy = (delta: number) => {
    const { x, viewportWidth, contentWidth } = tabsMetricsRef.current;
    const maxOffset = Math.max(0, contentWidth - viewportWidth);
    const nextX = Math.max(0, Math.min(maxOffset, x + delta));
    if (Math.abs(nextX - x) < 0.5) return;
    tabsMetricsRef.current.x = nextX;
    mobileTabsRef.current?.scrollTo({ x: nextX, animated: false });
  };

  const selectSectionTab = (id: ProfileSectionId) => {
    setActiveTab(id);
    if (id !== 'privacy') {
      setLockedSectionUnlocked(false);
    }
  };

  const handleSelectMobileTab = (id: ProfileSectionId) => {
    selectSectionTab(id);
    const layout = tabItemOffsetsRef.current[id];
    const { viewportWidth, contentWidth } = tabsMetricsRef.current;
    if (layout && viewportWidth > 0) {
      const targetX = Math.max(
        0,
        Math.min(
          Math.max(0, contentWidth - viewportWidth),
          layout.x - (viewportWidth - layout.width) / 2
        )
      );
      tabsMetricsRef.current.x = targetX;
      mobileTabsRef.current?.scrollTo({ x: targetX, animated: true });
    }
  };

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

  const lockedConversations = useMemo(
    () => conversations.filter((c) => Boolean(c.conversation.isLocked)),
    [conversations]
  );

  const visibleConversationsCount = conversations.length - lockedConversations.length;

  const currentSection = useMemo(
    () =>
      PROFILE_SECTIONS.find((s) => s.id === activeTab) ?? PROFILE_SECTIONS[0],
    [activeTab]
  );

  if (!user) return null;

  const privacy: PrivacySettings = {
    ...DEFAULT_PRIVACY_SETTINGS,
    ...user.privacy,
  };

  const privacyStrictCount =
    (privacy.showLastSeen ? 0 : 1) +
    (privacy.showOnlineStatus ? 0 : 1) +
    (privacy.readReceipts ? 0 : 1);

  const privacyPostureLabel =
    privacyStrictCount === 0
      ? 'Open'
      : privacyStrictCount === 3
        ? 'Maximum Privacy'
        : 'Balanced';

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

  const activeWallpaperLabel =
    CHAT_WALLPAPERS.find((w) => w.id === wallpaper)?.label ??
    customWallpapers.find((w) => w.id === wallpaper)?.label ??
    'Classic';

  const handleImportWallpaper = async () => {
    if (importingWallpaper) return;
    setImportingWallpaper(true);
    try {
      if (Platform.OS !== 'web') {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Permission required',
            'Please allow photo library access to import a custom chat wallpaper.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.88,
      });

      const asset = result.assets?.[0];
      if (result.canceled || !asset?.uri) return;

      const finalUri =
        Platform.OS === 'web'
          ? await prepareWallpaperUriOnWeb(asset.uri)
          : asset.uri;

      const rawName = asset.fileName?.replace(/\.[^.]+$/, '').trim();
      const label =
        rawName && rawName.length > 0 && rawName.length <= 22
          ? rawName
          : `My Photo ${customWallpapers.length + 1}`;

      addCustomWallpaper(finalUri, label);
    } finally {
      setImportingWallpaper(false);
    }
  };

  const handleBackupNow = async () => {
    if (!backupInfo?.googleAccountEmail) {
      setGoogleModalOpen(true);
      return;
    }
    setBackupNotice(null);
    const result = await runChatBackup();
    setBackupNotice(
      `Synced ${result.messageCount} messages (${result.sizeLabel}) to ${result.googleAccountEmail}.`
    );
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
  };

  const renderBadgeForSection = (id: ProfileSectionId): string | null => {
    if (id === 'privacy' && blockedUserIds.length > 0) {
      return `${blockedUserIds.length}`;
    }
    if (id === 'appearance') {
      return mode === 'dark' ? 'Dark' : 'Light';
    }
    if (id === 'backup') {
      return backupInfo?.googleAccountEmail ? 'Linked' : null;
    }
    return null;
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
    >
      <LiquidBackdrop />
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          !isDesktop && styles.topBarMobile,
          webGlassBlur,
          {
            backgroundColor: glass.headerBg,
            borderBottomColor: glass.cardBorder,
          },
        ]}
      >
        <View style={styles.topBarLeft}>
          <Pressable
            onPress={handleBack}
            hitSlop={10}
            style={({ pressed }) => [
              styles.backBtn,
              webSubtleBlur,
              {
                backgroundColor: glass.pillBg,
                borderColor: glass.cardBorder,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.text} />
          </Pressable>
          <View>
            <Text style={[styles.topTitle, { color: colors.text }]}>
              Settings
            </Text>
            {isDesktop && (
              <Text style={[styles.topSub, { color: colors.textSecondary }]}>
                Chime Account & Workspace
              </Text>
            )}
          </View>
        </View>

        <View style={styles.topRight}>
          {isDesktop && (
            <View
              style={[
                styles.envBadge,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[styles.envDot, { backgroundColor: colors.primary }]}
              />
              <Text style={[styles.envText, { color: colors.primary }]}>
                Phase 1 Preview
              </Text>
            </View>
          )}
          <ThemeToggle compact />
        </View>
      </View>

      <View style={styles.workspaceBody}>
        {/* Desktop Left Navigation Rail */}
        {isDesktop && (
          <View
            style={[
              styles.sidebar,
              webGlassBlur,
              {
                backgroundColor: glass.headerBg,
                borderRightColor: glass.cardBorder,
              },
            ]}
          >
            {/* Compact Identity Tile */}
            <View
              style={[
                styles.railIdentity,
                webSubtleBlur,
                {
                  backgroundColor: glass.elevatedBg,
                  borderColor: glass.cardBorder,
                },
              ]}
            >
              <Avatar
                name={user.displayName}
                color={user.avatarColor}
                imageUri={user.avatarUri}
                size={46}
                isOnline={privacy.showOnlineStatus}
              />
              <View style={styles.railIdentityText}>
                <Text
                  numberOfLines={1}
                  style={[styles.railName, { color: colors.text }]}
                >
                  {user.displayName}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.railHandle, { color: colors.primary }]}
                >
                  @{user.username}
                </Text>
              </View>
            </View>

            {/* Navigation Items */}
            <View style={styles.railNavList}>
              {PROFILE_SECTIONS.map((sec) => {
                const selected = activeTab === sec.id;
                const badge = renderBadgeForSection(sec.id);
                return (
                  <Pressable
                    key={sec.id}
                    onPress={() => selectSectionTab(sec.id)}
                    style={({ pressed }) => [
                      styles.railNavItem,
                      selected && webSubtleBlur,
                      {
                        backgroundColor: selected
                          ? glass.pillActiveBg
                          : pressed
                            ? glass.pillBg
                            : 'transparent',
                        borderColor: selected
                          ? glass.pillActiveBorder
                          : 'transparent',
                      },
                    ]}
                  >
                    <View style={styles.railNavLeft}>
                      <Ionicons
                        name={sec.icon}
                        size={18}
                        color={
                          selected ? colors.primary : colors.textSecondary
                        }
                      />
                      <Text
                        style={[
                          styles.railNavLabel,
                          {
                            color: selected ? colors.primary : colors.text,
                            fontWeight: selected ? '700' : '600',
                          },
                        ]}
                      >
                        {sec.label}
                      </Text>
                    </View>
                    {badge && (
                      <View
                        style={[
                          styles.railBadge,
                          {
                            backgroundColor: selected
                              ? colors.surface
                              : colors.surfaceMuted,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.railBadgeText,
                            {
                              color: selected
                                ? colors.primary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {badge}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.railFooter}>
              <Pressable
                onPress={() => void handleSignOut()}
                style={({ pressed }) => [
                  styles.railSignOut,
                  {
                    backgroundColor: colors.dangerSoft,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="log-out-outline"
                  size={17}
                  color={colors.danger}
                />
                <Text
                  style={[styles.railSignOutText, { color: colors.danger }]}
                >
                  Sign Out
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Main Content Canvas */}
        <View style={styles.mainPane}>
          {/* Mobile Horizontal Tab Bar */}
          {!isDesktop && (
            <View
              {...(Platform.OS === 'web'
                ? ({
                    onWheel: (evt: {
                      deltaX?: number;
                      deltaY?: number;
                      preventDefault?: () => void;
                    }) => {
                      const delta =
                        Math.abs(evt.deltaY ?? 0) > Math.abs(evt.deltaX ?? 0)
                          ? (evt.deltaY ?? 0)
                          : (evt.deltaX ?? 0);
                      if (delta !== 0) {
                        evt.preventDefault?.();
                        scrollMobileTabsBy(delta);
                      }
                    },
                  } as object)
                : {})}
              style={[
                styles.mobileTabsWrap,
                webGlassBlur,
                {
                  backgroundColor: glass.headerBg,
                  borderBottomColor: glass.cardBorder,
                },
              ]}
            >
              <ScrollView
                ref={mobileTabsRef}
                horizontal
                style={styles.mobileTabsScroll}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.mobileTabsContent}
                scrollEventThrottle={32}
                onLayout={(e) => {
                  tabsMetricsRef.current.viewportWidth =
                    e.nativeEvent.layout.width;
                }}
                onContentSizeChange={(cw) => {
                  tabsMetricsRef.current.contentWidth = cw;
                }}
                onScroll={(e) => {
                  tabsMetricsRef.current.x = e.nativeEvent.contentOffset.x;
                }}
              >
                {PROFILE_SECTIONS.map((sec) => {
                  const selected = activeTab === sec.id;
                  return (
                    <Pressable
                      key={sec.id}
                      onLayout={(e) => {
                        tabItemOffsetsRef.current[sec.id] = {
                          x: e.nativeEvent.layout.x,
                          width: e.nativeEvent.layout.width,
                        };
                      }}
                      onPress={() => handleSelectMobileTab(sec.id)}
                      style={[
                        styles.mobileTabPill,
                        {
                          backgroundColor: selected
                            ? glass.pillActiveBg
                            : glass.pillBg,
                          borderColor: selected
                            ? glass.pillActiveBorder
                            : glass.cardBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name={sec.icon}
                        size={15}
                        color={
                          selected ? colors.primary : colors.textSecondary
                        }
                      />
                      <Text
                        style={[
                          styles.mobileTabLabel,
                          {
                            color: selected
                              ? colors.primary
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {sec.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <ScrollView
            style={styles.mainScroll}
            contentContainerStyle={[
              styles.scrollContent,
              !isDesktop && styles.scrollContentMobile,
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.container}>
              {/* Section Heading */}
              <View style={styles.pageHeader}>
                <Text
                  style={[
                    styles.pageTitle,
                    !isDesktop && styles.pageTitleMobile,
                    { color: colors.text },
                  ]}
                >
                  {currentSection.title}
                </Text>
                <Text
                  style={[styles.pageSubtitle, { color: colors.textSecondary }]}
                >
                  {currentSection.subtitle}
                </Text>
              </View>

              {/* ACCOUNT TAB */}
              {activeTab === 'account' && (
                <View style={styles.stack}>
                  {/* Enterprise Profile Hero Card */}
                  <View style={glassCardStyle}>
                    <View style={styles.heroBody}>
                      <View style={styles.heroTopRow}>
                        <Pressable
                          onPress={() => setEditOpen(true)}
                          accessibilityRole="button"
                          accessibilityLabel="Change profile picture"
                          style={({ pressed }) => [
                            styles.avatarRing,
                            {
                              backgroundColor: glass.elevatedBg,
                              borderColor: glass.cardBorder,
                              opacity: pressed ? 0.88 : 1,
                            },
                          ]}
                        >
                          <Avatar
                            name={user.displayName}
                            color={user.avatarColor}
                            imageUri={user.avatarUri}
                            size={96}
                            isOnline={privacy.showOnlineStatus}
                          />
                        </Pressable>

                        <View style={styles.heroActions}>
                          <Pressable
                            onPress={() => setEditOpen(true)}
                            style={({ pressed }) => ({
                              opacity: pressed ? 0.86 : 1,
                            })}
                          >
                            <LinearGradient
                              colors={[colors.peachStart, colors.peachEnd]}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                              style={styles.primaryPillBtn}
                            >
                              <Ionicons
                                name="pencil"
                                size={14}
                                color="#FFFFFF"
                              />
                              <Text style={styles.primaryPillText}>
                                Edit Profile
                              </Text>
                            </LinearGradient>
                          </Pressable>
                        </View>
                      </View>

                      <View style={styles.identityBlock}>
                        <View style={styles.nameBadgeRow}>
                          <Text
                            style={[styles.displayName, { color: colors.text }]}
                          >
                            {user.displayName}
                          </Text>
                          <View
                            style={[
                              styles.roleChip,
                              { backgroundColor: colors.primarySoft },
                            ]}
                          >
                            <Text
                              style={[
                                styles.roleChipText,
                                { color: colors.primary },
                              ]}
                            >
                              @{user.username}
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[styles.email, { color: colors.textSecondary }]}
                        >
                          {user.email}
                        </Text>
                        <Text style={[styles.bio, { color: colors.text }]}>
                          {user.bio || 'Hey there! I am using Chime.'}
                        </Text>
                      </View>

                      {/* KPI Metrics Strip */}
                      <View
                        style={[
                          styles.kpiRow,
                          webSubtleBlur,
                          {
                            backgroundColor: glass.elevatedBg,
                            borderColor: glass.cardBorder,
                          },
                        ]}
                      >
                        <View style={styles.kpiTile}>
                          <Text
                            style={[styles.kpiValue, { color: colors.text }]}
                          >
                            {visibleConversationsCount}
                          </Text>
                          <Text
                            style={[
                              styles.kpiLabel,
                              { color: colors.textSecondary },
                            ]}
                          >
                            Chats
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.kpiDivider,
                            { backgroundColor: colors.border },
                          ]}
                        />
                        <View style={styles.kpiTile}>
                          <Text
                            style={[styles.kpiValue, { color: colors.text }]}
                          >
                            {starredMessages.length}
                          </Text>
                          <Text
                            style={[
                              styles.kpiLabel,
                              { color: colors.textSecondary },
                            ]}
                          >
                            Starred Items
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.kpiDivider,
                            { backgroundColor: colors.border },
                          ]}
                        />
                        <View style={styles.kpiTile}>
                          <Text
                            style={[styles.kpiValue, { color: colors.text }]}
                          >
                            {blockedUserIds.length}
                          </Text>
                          <Text
                            style={[
                              styles.kpiLabel,
                              { color: colors.textSecondary },
                            ]}
                          >
                            Blocked
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Starred Messages Shortcut Card */}
                  <Pressable
                    onPress={() => router.push('/starred')}
                    style={({ pressed }) => [
                      glassCardStyle,
                      styles.navCardRow,
                      {
                        opacity: pressed ? 0.82 : 1,
                      },
                    ]}
                  >
                    <View style={styles.rowLeft}>
                      <View
                        style={[
                          styles.rowIconWrap,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Ionicons
                          name="star"
                          size={18}
                          color={colors.primary}
                        />
                      </View>
                      <View style={styles.rowText}>
                        <Text style={[styles.rowTitle, { color: colors.text }]}>
                          Starred Messages
                        </Text>
                        <Text
                          style={[
                            styles.rowDescription,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Browse saved addresses, important notes & links
                        </Text>
                      </View>
                    </View>

                    <View style={styles.navCardRight}>
                      <View
                        style={[
                          styles.countBadge,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.countBadgeText,
                            { color: colors.primary },
                          ]}
                        >
                          {starredMessages.length}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textMuted}
                      />
                    </View>
                  </Pressable>

                  {/* Account Details Card */}
                  <View style={[glassCardStyle, styles.paddedCard]}>
                    <Text
                      style={[
                        styles.cardSectionHeading,
                        { color: colors.textSecondary },
                      ]}
                    >
                      ACCOUNT DETAILS
                    </Text>
                    <KeyValueRow
                      label="Account ID"
                      value={user.id}
                      mono
                    />
                    <Divider full />
                    <KeyValueRow
                      label="Handle"
                      value={`@${user.username}`}
                    />
                    <Divider full />
                    <KeyValueRow
                      label="Storage Mode"
                      value="Local Preview (Phase 1)"
                    />
                  </View>

                  {!isDesktop && (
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
                      <Ionicons
                        name="log-out-outline"
                        size={18}
                        color={colors.danger}
                      />
                      <Text
                        style={[styles.signOutText, { color: colors.danger }]}
                      >
                        Sign Out of @{user.username}
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              {/* PRIVACY TAB */}
              {activeTab === 'privacy' && (
                <View style={styles.stack}>
                  {/* Posture Banner */}
                  <View
                    style={[
                      styles.postureBanner,
                      webSubtleBlur,
                      {
                        backgroundColor: glass.pillActiveBg,
                        borderColor: glass.pillActiveBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="shield-checkmark"
                      size={20}
                      color={colors.primary}
                    />
                    <View style={styles.postureTextWrap}>
                      <Text
                        style={[styles.postureTitle, { color: colors.text }]}
                      >
                        Privacy Posture: {privacyPostureLabel}
                      </Text>
                      <Text
                        style={[
                          styles.postureSub,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {privacy.showLastSeen
                          ? 'Contacts can see your last seen timestamp.'
                          : 'Your last seen timestamp is hidden from contacts.'}
                      </Text>
                    </View>
                  </View>

                  {/* Visibility Controls */}
                  <View style={glassCardStyle}>
                    <SettingToggleRow
                      icon="time-outline"
                      title="Show Last Seen Time"
                      description="Allow contacts to view when you were last active"
                      value={privacy.showLastSeen}
                      onValueChange={(v) =>
                        void handleTogglePrivacy('showLastSeen', v)
                      }
                    />
                    <Divider />
                    <SettingToggleRow
                      icon="radio-button-on-outline"
                      title="Show Online Status"
                      description="Display a live active dot when you are online"
                      value={privacy.showOnlineStatus}
                      onValueChange={(v) =>
                        void handleTogglePrivacy('showOnlineStatus', v)
                      }
                    />
                    <Divider />
                    <SettingToggleRow
                      icon="checkmark-done-outline"
                      title="Read Receipts"
                      description="Show read checkmarks in 1-on-1 conversations"
                      value={privacy.readReceipts}
                      onValueChange={(v) =>
                        void handleTogglePrivacy('readReceipts', v)
                      }
                    />
                  </View>

                  {/* Blocked Users Directory */}
                  <View style={glassCardStyle}>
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
                          <Text
                            style={[styles.rowTitle, { color: colors.text }]}
                          >
                            Blocked Users
                          </Text>
                          <Text
                            style={[
                              styles.rowDescription,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {blockedUserIds.length === 0
                              ? 'No contacts are currently blocked'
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
                        <Ionicons
                          name="add"
                          size={15}
                          color={colors.primary}
                        />
                        <Text
                          style={[
                            styles.blockAddText,
                            { color: colors.primary },
                          ]}
                        >
                          Block Contact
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
                                size={38}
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

                  {/* Locked Chats Section */}
                  <View style={glassCardStyle}>
                    <View style={styles.blockedHeaderRow}>
                      <View style={styles.rowLeft}>
                        <View
                          style={[
                            styles.rowIconWrap,
                            { backgroundColor: glass.pillActiveBg },
                          ]}
                        >
                          <Ionicons
                            name={
                              lockedSectionUnlocked
                                ? 'lock-open-outline'
                                : 'lock-closed-outline'
                            }
                            size={18}
                            color={colors.primary}
                          />
                        </View>
                        <View style={styles.rowText}>
                          <Text
                            style={[styles.rowTitle, { color: colors.text }]}
                          >
                            Locked Chats
                          </Text>
                          <Text
                            style={[
                              styles.rowDescription,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {lockedConversations.length === 0
                              ? 'No locked chats yet'
                              : lockedSectionUnlocked
                                ? `${lockedConversations.length} locked ${lockedConversations.length === 1 ? 'chat' : 'chats'} visible`
                                : `${lockedConversations.length} hidden ${lockedConversations.length === 1 ? 'chat' : 'chats'} • PIN required`}
                          </Text>
                        </View>
                      </View>

                      {lockedConversations.length > 0 && (
                        <Pressable
                          onPress={() => {
                            if (lockedSectionUnlocked) {
                              setLockedSectionUnlocked(false);
                            } else {
                              setUnlockPinModalOpen(true);
                            }
                          }}
                          style={({ pressed }) => [
                            styles.blockAddBtn,
                            {
                              backgroundColor: colors.primarySoft,
                              borderColor: colors.border,
                              opacity: pressed ? 0.78 : 1,
                            },
                          ]}
                        >
                          <Ionicons
                            name={
                              lockedSectionUnlocked
                                ? 'eye-off-outline'
                                : 'key-outline'
                            }
                            size={14}
                            color={colors.primary}
                          />
                          <Text
                            style={[
                              styles.blockAddText,
                              { color: colors.primary },
                            ]}
                          >
                            {lockedSectionUnlocked ? 'Hide' : 'Unlock'}
                          </Text>
                        </Pressable>
                      )}
                    </View>

                    {lockedConversations.length === 0 ? (
                      <View
                        style={[
                          styles.lockedEmptyHint,
                          { borderTopColor: colors.divider },
                        ]}
                      >
                        <Text
                          style={[
                            styles.lockedEmptyText,
                            { color: colors.textMuted },
                          ]}
                        >
                          To lock a chat, open the conversation → tap the
                          contact header → choose &ldquo;Lock this chat&rdquo;.
                        </Text>
                      </View>
                    ) : (
                      lockedSectionUnlocked && (
                        <View
                          style={[
                            styles.blockedListWrap,
                            { borderTopColor: colors.divider },
                          ]}
                        >
                          {lockedConversations.map((item) => (
                            <Pressable
                              key={item.conversation.id}
                              onPress={() =>
                                router.push({
                                  pathname: '/chat/[id]',
                                  params: { id: item.conversation.id },
                                })
                              }
                              style={({ pressed }) => [
                                styles.blockedUserRow,
                                {
                                  borderBottomColor: colors.divider,
                                  backgroundColor: pressed
                                    ? glass.pillBg
                                    : 'transparent',
                                },
                              ]}
                            >
                              <Avatar
                                name={item.peer.displayName}
                                color={item.peer.avatarColor}
                                imageUri={item.peer.avatarUri}
                                size={38}
                              />
                              <View style={styles.blockedUserMeta}>
                                <Text
                                  numberOfLines={1}
                                  style={[
                                    styles.blockedUserName,
                                    { color: colors.text },
                                  ]}
                                >
                                  {item.peer.displayName}
                                </Text>
                                <Text
                                  numberOfLines={1}
                                  style={[
                                    styles.blockedUserHandle,
                                    { color: colors.textSecondary },
                                  ]}
                                >
                                  {item.conversation.lastMessageText ||
                                    `@${item.peer.username}`}
                                </Text>
                              </View>
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  void unlockConversation(
                                    item.conversation.id
                                  );
                                }}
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
                                  Unlock
                                </Text>
                              </Pressable>
                            </Pressable>
                          ))}
                        </View>
                      )
                    )}
                  </View>
                </View>
              )}

              {/* APPEARANCE TAB */}
              {activeTab === 'appearance' && (
                <View style={styles.stack}>
                  {/* Live Chat Preview Card */}
                  <View style={[glassCardStyle, styles.livePreviewCard]}>
                    <View style={styles.livePreviewHeader}>
                      <Text
                        style={[
                          styles.cardSectionHeading,
                          { color: colors.textSecondary },
                        ]}
                      >
                        LIVE PREVIEW
                      </Text>
                      <Text
                        style={[
                          styles.wallpaperActiveName,
                          { color: colors.primary },
                        ]}
                      >
                        {mode === 'dark' ? 'Dark Espresso' : 'Light Peach'} •{' '}
                        {activeWallpaperLabel}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.livePreviewCanvas,
                        { borderColor: colors.border },
                      ]}
                    >
                      <ChatWallpaper wallpaperId={wallpaper} />
                      <View
                        style={[
                          styles.previewBubblePeer,
                          {
                            backgroundColor: colors.bubbleReceived,
                            borderColor: colors.bubbleReceivedBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.previewBubbleText,
                            { color: colors.bubbleReceivedText },
                          ]}
                        >
                          Kohomada machan? New Chime look eka patta!
                        </Text>
                      </View>
                      <LinearGradient
                        colors={[colors.bubbleSentStart, colors.bubbleSentEnd]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.previewBubbleMine}
                      >
                        <Text style={styles.previewBubbleMineText}>
                          Ow! Peach theme + custom wallpaper niyameta set.
                        </Text>
                      </LinearGradient>
                    </View>
                  </View>

                  {/* Theme & Wallpapers Card */}
                  <View style={[glassCardStyle, styles.appearanceCard]}>
                    <Text
                      style={[
                        styles.cardSectionHeading,
                        { color: colors.textSecondary },
                      ]}
                    >
                      COLOR THEME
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
                            style={[
                              styles.themeDot,
                              { backgroundColor: '#FA7A58' },
                            ]}
                          />
                          <Ionicons name="sunny" size={18} color="#3B211A" />
                        </View>
                        <Text
                          style={[
                            styles.themeOptionTitle,
                            { color: '#3B211A' },
                          ]}
                        >
                          Light Peach
                        </Text>
                        <Text
                          style={[styles.themeOptionSub, { color: '#735850' }]}
                        >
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
                            style={[
                              styles.themeDot,
                              { backgroundColor: '#F08364' },
                            ]}
                          />
                          <Ionicons name="moon" size={18} color="#FAF2ED" />
                        </View>
                        <Text
                          style={[
                            styles.themeOptionTitle,
                            { color: '#FAF2ED' },
                          ]}
                        >
                          Dark Espresso
                        </Text>
                        <Text
                          style={[styles.themeOptionSub, { color: '#C8B4AC' }]}
                        >
                          Cozy night palette
                        </Text>
                      </Pressable>
                    </View>

                    <View
                      style={[
                        styles.wallpaperDivider,
                        { backgroundColor: colors.divider },
                      ]}
                    />

                    <View style={styles.wallpaperHeaderRow}>
                      <View style={styles.wallpaperHeaderLeft}>
                        <Text
                          style={[
                            styles.cardSectionHeading,
                            { color: colors.textSecondary },
                          ]}
                        >
                          CHAT WALLPAPER
                        </Text>
                        <Text
                          style={[
                            styles.wallpaperActiveName,
                            { color: colors.primary },
                          ]}
                        >
                          • {activeWallpaperLabel}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => void handleImportWallpaper()}
                        disabled={importingWallpaper}
                        accessibilityRole="button"
                        accessibilityLabel="Import wallpaper from device gallery"
                        style={({ pressed }) => [
                          styles.importGalleryPill,
                          webSubtleBlur,
                          {
                            backgroundColor: glass.pillActiveBg,
                            borderColor: glass.pillActiveBorder,
                            opacity: importingWallpaper || pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        {importingWallpaper ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.primary}
                          />
                        ) : (
                          <Ionicons
                            name="images-outline"
                            size={14}
                            color={colors.primary}
                          />
                        )}
                        <Text
                          style={[
                            styles.importGalleryText,
                            { color: colors.primary },
                          ]}
                        >
                          {importingWallpaper ? 'Importing...' : 'From Gallery'}
                        </Text>
                      </Pressable>
                    </View>

                    <View style={styles.wallpaperGrid}>
                      {/* Add From Gallery Tile */}
                      <Pressable
                        onPress={() => void handleImportWallpaper()}
                        disabled={importingWallpaper}
                        style={({ pressed }) => [
                          styles.wallpaperTile,
                          !isDesktop && styles.wallpaperTileMobile,
                          styles.wallpaperImportTile,
                          webSubtleBlur,
                          {
                            borderColor: glass.pillActiveBorder,
                            backgroundColor: glass.elevatedBg,
                            opacity: importingWallpaper || pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.wallpaperPreviewBox,
                            styles.wallpaperImportPreview,
                            { backgroundColor: glass.pillActiveBg },
                          ]}
                        >
                          {importingWallpaper ? (
                            <ActivityIndicator
                              size="small"
                              color={colors.primary}
                            />
                          ) : (
                            <Ionicons
                              name="add-circle-outline"
                              size={26}
                              color={colors.primary}
                            />
                          )}
                        </View>
                        <View style={styles.wallpaperMeta}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.wallpaperLabel,
                              { color: colors.primary },
                            ]}
                          >
                            Add Wallpaper
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.wallpaperSub,
                              { color: colors.textSecondary },
                            ]}
                          >
                            Device gallery
                          </Text>
                        </View>
                      </Pressable>

                      {/* User Imported Wallpapers */}
                      {customWallpapers.map((custom) => {
                        const selected = wallpaper === custom.id;
                        return (
                          <Pressable
                            key={custom.id}
                            onPress={() => setWallpaper(custom.id)}
                            style={({ pressed }) => [
                              styles.wallpaperTile,
                              !isDesktop && styles.wallpaperTileMobile,
                              {
                                borderColor: selected
                                  ? colors.primary
                                  : colors.border,
                                borderWidth: selected ? 2 : 1,
                                backgroundColor: colors.surface,
                                opacity: pressed ? 0.85 : 1,
                              },
                            ]}
                          >
                            <View style={styles.wallpaperPreviewBox}>
                              <ChatWallpaper
                                wallpaperId={custom.id}
                                customUri={custom.uri}
                              />
                              <View style={styles.miniBubblesWrap}>
                                <View
                                  style={[
                                    styles.miniBubblePeer,
                                    { backgroundColor: colors.bubbleReceived },
                                  ]}
                                />
                                <View
                                  style={[
                                    styles.miniBubbleMine,
                                    { backgroundColor: colors.primary },
                                  ]}
                                />
                              </View>
                              <Pressable
                                onPress={(e) => {
                                  e.stopPropagation?.();
                                  removeCustomWallpaper(custom.id);
                                }}
                                hitSlop={6}
                                accessibilityRole="button"
                                accessibilityLabel={`Remove ${custom.label}`}
                                style={({ pressed }) => [
                                  styles.wallpaperRemoveBtn,
                                  { opacity: pressed ? 0.7 : 1 },
                                ]}
                              >
                                <Ionicons
                                  name="close"
                                  size={11}
                                  color="#FFFFFF"
                                />
                              </Pressable>
                              {selected && (
                                <View
                                  style={[
                                    styles.wallpaperCheck,
                                    { backgroundColor: colors.primary },
                                  ]}
                                >
                                  <Ionicons
                                    name="checkmark"
                                    size={11}
                                    color="#FFFFFF"
                                  />
                                </View>
                              )}
                            </View>
                            <View style={styles.wallpaperMeta}>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.wallpaperLabel,
                                  { color: colors.text },
                                ]}
                              >
                                {custom.label}
                              </Text>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.wallpaperSub,
                                  { color: colors.textSecondary },
                                ]}
                              >
                                Custom gallery
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}

                      {/* Built-in Presets */}
                      {CHAT_WALLPAPERS.map((wp) => {
                        const selected = wallpaper === wp.id;
                        return (
                          <Pressable
                            key={wp.id}
                            onPress={() => setWallpaper(wp.id)}
                            style={({ pressed }) => [
                              styles.wallpaperTile,
                              !isDesktop && styles.wallpaperTileMobile,
                              {
                                borderColor: selected
                                  ? colors.primary
                                  : colors.border,
                                borderWidth: selected ? 2 : 1,
                                backgroundColor: colors.surface,
                                opacity: pressed ? 0.85 : 1,
                              },
                            ]}
                          >
                            <View style={styles.wallpaperPreviewBox}>
                              <ChatWallpaper wallpaperId={wp.id} />
                              <View style={styles.miniBubblesWrap}>
                                <View
                                  style={[
                                    styles.miniBubblePeer,
                                    { backgroundColor: colors.bubbleReceived },
                                  ]}
                                />
                                <View
                                  style={[
                                    styles.miniBubbleMine,
                                    { backgroundColor: colors.primary },
                                  ]}
                                />
                              </View>
                              {selected && (
                                <View
                                  style={[
                                    styles.wallpaperCheck,
                                    { backgroundColor: colors.primary },
                                  ]}
                                >
                                  <Ionicons
                                    name="checkmark"
                                    size={11}
                                    color="#FFFFFF"
                                  />
                                </View>
                              )}
                            </View>
                            <View style={styles.wallpaperMeta}>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.wallpaperLabel,
                                  { color: colors.text },
                                ]}
                              >
                                {wp.label}
                              </Text>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.wallpaperSub,
                                  { color: colors.textSecondary },
                                ]}
                              >
                                {wp.subtitle}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>

                    {wallpaper.startsWith('custom_') && (
                      <View
                        style={[
                          styles.dimmingSection,
                          { borderTopColor: colors.divider },
                        ]}
                      >
                        <Text
                          style={[
                            styles.cardSectionHeading,
                            { color: colors.textSecondary },
                          ]}
                        >
                          PHOTO READABILITY DIMMING
                        </Text>
                        <View style={styles.dimmingPillsRow}>
                          {(
                            [
                              { id: 'clear', label: 'Clear' },
                              { id: 'balanced', label: 'Balanced' },
                              { id: 'deep', label: 'Deep' },
                            ] as { id: WallpaperDimLevel; label: string }[]
                          ).map((opt) => {
                            const selected = wallpaperDim === opt.id;
                            return (
                              <Pressable
                                key={opt.id}
                                onPress={() => setWallpaperDim(opt.id)}
                                style={[
                                  styles.dimmingPill,
                                  webSubtleBlur,
                                  {
                                    backgroundColor: selected
                                      ? glass.pillActiveBg
                                      : glass.pillBg,
                                    borderColor: selected
                                      ? glass.pillActiveBorder
                                      : glass.cardBorder,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.dimmingPillText,
                                    {
                                      color: selected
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
                    )}
                  </View>
                </View>
              )}

              {/* CLOUD BACKUP TAB */}
              {activeTab === 'backup' && (
                <View style={styles.stack}>
                  <View style={[glassCardStyle, styles.backupCard]}>
                    <Pressable
                      onPress={() => setGoogleModalOpen(true)}
                      style={({ pressed }) => [
                        styles.googleAccountRow,
                        webSubtleBlur,
                        {
                          backgroundColor: glass.elevatedBg,
                          borderColor: glass.cardBorder,
                          opacity: pressed ? 0.82 : 1,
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
                      <Text
                        style={[styles.changeLabel, { color: colors.primary }]}
                      >
                        {backupInfo?.googleAccountEmail ? 'Manage' : 'Connect'}
                      </Text>
                    </Pressable>

                    <View style={styles.backupSummary}>
                      <Text style={[styles.rowTitle, { color: colors.text }]}>
                        Last Google Drive Snapshot
                      </Text>
                      <Text
                        style={[
                          styles.rowDescription,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {formatBackupTimestamp(backupInfo?.lastBackupAt ?? null)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.kpiRow,
                        webSubtleBlur,
                        {
                          backgroundColor: glass.elevatedBg,
                          borderColor: glass.cardBorder,
                        },
                      ]}
                    >
                      <View style={styles.kpiTile}>
                        <Text style={[styles.kpiValue, { color: colors.text }]}>
                          {backupInfo?.conversationCount ?? 0}
                        </Text>
                        <Text
                          style={[
                            styles.kpiLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Chats
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.kpiDivider,
                          { backgroundColor: colors.border },
                        ]}
                      />
                      <View style={styles.kpiTile}>
                        <Text style={[styles.kpiValue, { color: colors.text }]}>
                          {backupInfo?.messageCount ?? 0}
                        </Text>
                        <Text
                          style={[
                            styles.kpiLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Messages
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.kpiDivider,
                          { backgroundColor: colors.border },
                        ]}
                      />
                      <View style={styles.kpiTile}>
                        <Text style={[styles.kpiValue, { color: colors.text }]}>
                          {backupInfo?.sizeLabel ?? '0 B'}
                        </Text>
                        <Text
                          style={[
                            styles.kpiLabel,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Backup Size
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
                          style={[
                            styles.noticeText,
                            { color: colors.primary },
                          ]}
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

                    <View style={styles.frequencyBlock}>
                      <Text
                        style={[
                          styles.frequencyLabel,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Auto-backup Schedule
                      </Text>
                      <View style={styles.frequencyRow}>
                        {BACKUP_FREQUENCIES.map((opt) => {
                          const active =
                            (backupInfo?.frequency ?? 'weekly') === opt.value;
                          return (
                            <Pressable
                              key={opt.value}
                              onPress={() =>
                                void updateBackupSettings({
                                  frequency: opt.value,
                                })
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
                        <Text
                          style={[styles.wifiTitle, { color: colors.text }]}
                        >
                          Back up using Wi-Fi only
                        </Text>
                        <Text
                          style={[
                            styles.rowDescription,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Pause automatic backups on cellular data
                        </Text>
                      </View>
                      <Switch
                        value={backupInfo?.wifiOnly ?? true}
                        onValueChange={(wifiOnly) =>
                          void updateBackupSettings({ wifiOnly })
                        }
                        trackColor={{
                          false: colors.border,
                          true: colors.peachEnd,
                        }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  </View>
                </View>
              )}

              {/* PREFERENCES TAB */}
              {activeTab === 'preferences' && (
                <View style={styles.stack}>
                  <View style={glassCardStyle}>
                    <SettingToggleRow
                      icon="notifications-outline"
                      title="Message Notifications"
                      description="Receive alerts for new incoming 1-on-1 messages"
                      value={prefs.notificationsEnabled}
                      onValueChange={(v) =>
                        handleTogglePref('notificationsEnabled', v)
                      }
                    />
                    <Divider />
                    <SettingToggleRow
                      icon="musical-notes-outline"
                      title="Chime Sound Effects"
                      description="Play subtle Chime tone on sent & received messages"
                      value={prefs.chimeSoundsEnabled}
                      onValueChange={(v) =>
                        handleTogglePref('chimeSoundsEnabled', v)
                      }
                    />
                  </View>

                  <View style={[glassCardStyle, styles.paddedCard]}>
                    <Text
                      style={[
                        styles.cardSectionHeading,
                        { color: colors.textSecondary },
                      ]}
                    >
                      APPLICATION INFO
                    </Text>
                    <KeyValueRow label="Application" value="Chime Messenger" />
                    <Divider full />
                    <KeyValueRow label="Version" value="1.0.0" />
                    <Divider full />
                    <KeyValueRow
                      label="Backend Status"
                      value="Phase 1 Local • Supabase Ready"
                    />
                  </View>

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
                    <Ionicons
                      name="log-out-outline"
                      size={18}
                      color={colors.danger}
                    />
                    <Text style={[styles.signOutText, { color: colors.danger }]}>
                      Sign Out of @{user.username}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </View>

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

      <ChatLockPinModal
        key={`privacy-unlock-${unlockPinModalOpen ? 'open' : 'closed'}`}
        visible={unlockPinModalOpen}
        mode="unlock"
        hasExistingPin={hasChatLockPin}
        onClose={() => setUnlockPinModalOpen(false)}
        onSubmitPin={async (pin) => {
          const ok = await verifyChatLockPin(pin);
          if (!ok) {
            throw new Error('Incorrect 4-digit PIN. Please try again.');
          }
          setLockedSectionUnlocked(true);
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

function KeyValueRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.kvRow}>
      <Text style={[styles.kvLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text
        numberOfLines={1}
        style={[
          styles.kvValue,
          mono && styles.kvMono,
          { color: colors.text },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

function Divider({ full = false }: { full?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.divider,
        full && styles.dividerFull,
        { backgroundColor: colors.divider },
      ]}
    />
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
  topBarMobile: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  topSub: {
    fontSize: 12,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  envBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  envDot: {
    width: 7,
    height: 7,
    borderRadius: radii.full,
  },
  envText: {
    fontSize: 11,
    fontWeight: '700',
  },
  workspaceBody: {
    flex: 1,
    minHeight: 0,
    flexDirection: 'row',
  },
  sidebar: {
    width: 268,
    borderRightWidth: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  railIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  railIdentityText: {
    flex: 1,
    gap: 1,
  },
  railName: {
    fontSize: 14,
    fontWeight: '700',
  },
  railHandle: {
    fontSize: 12,
    fontWeight: '600',
  },
  railNavList: {
    flex: 1,
    gap: 4,
  },
  railNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  railNavLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  railNavLabel: {
    fontSize: 14,
  },
  railBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
  },
  railBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  railFooter: {
    paddingTop: spacing.sm,
  },
  railSignOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 42,
    borderRadius: radii.md,
  },
  railSignOutText: {
    fontSize: 13,
    fontWeight: '700',
  },
  mainPane: {
    flex: 1,
    minHeight: 0,
  },
  mainScroll: {
    flex: 1,
  },
  mobileTabsWrap: {
    borderBottomWidth: 1,
  },
  mobileTabsScroll: {
    width: '100%',
  },
  mobileTabsContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: spacing.sm,
    alignItems: 'center',
  },
  mobileTabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  mobileTabLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    alignItems: 'center',
  },
  scrollContentMobile: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  container: {
    width: '100%',
    maxWidth: 740,
    gap: spacing.lg,
  },
  pageHeader: {
    gap: 3,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  pageTitleMobile: {
    fontSize: 19,
  },
  pageSubtitle: {
    fontSize: 13,
    lineHeight: 19,
  },
  stack: {
    gap: spacing.lg,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  glassElevation: {
    shadowColor: '#26110A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 3,
  },
  paddedCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  heroBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  avatarRing: {
    borderRadius: radii.full,
    borderWidth: 3,
  },
  heroActions: {},
  primaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
    borderRadius: radii.full,
  },
  primaryPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  identityBlock: {
    gap: 4,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  displayName: {
    fontSize: 21,
    fontWeight: '800',
  },
  roleChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  email: {
    fontSize: 13,
  },
  bio: {
    fontSize: 14,
    marginTop: 4,
    lineHeight: 20,
  },
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingVertical: spacing.md,
  },
  kpiTile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  kpiValue: {
    fontSize: 17,
    fontWeight: '800',
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  kpiDivider: {
    width: 1,
    height: 28,
  },
  navCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 15,
    gap: spacing.md,
  },
  navCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: radii.full,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  cardSectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: spacing.md,
  },
  kvLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  kvValue: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  kvMono: {
    fontFamily: 'monospace',
  },
  postureBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
  },
  postureTextWrap: {
    flex: 1,
    gap: 2,
  },
  postureTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  postureSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    gap: spacing.md,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowIconWrap: {
    width: 38,
    height: 38,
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
    marginLeft: 68,
  },
  dividerFull: {
    marginLeft: 0,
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
    paddingHorizontal: 12,
    paddingVertical: 7,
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
    paddingVertical: 11,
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
  lockedEmptyHint: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  lockedEmptyText: {
    fontSize: 12,
    lineHeight: 17,
  },
  livePreviewCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  livePreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
  },
  livePreviewCanvas: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  previewBubblePeer: {
    alignSelf: 'flex-start',
    maxWidth: '78%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  previewBubbleText: {
    fontSize: 13,
  },
  previewBubbleMine: {
    alignSelf: 'flex-end',
    maxWidth: '78%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
  },
  previewBubbleMineText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
  },
  appearanceCard: {
    padding: spacing.lg,
    gap: spacing.md,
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
  wallpaperDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  wallpaperHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  wallpaperHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  importGalleryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  importGalleryText: {
    fontSize: 12,
    fontWeight: '700',
  },
  wallpaperActiveName: {
    fontSize: 12,
    fontWeight: '700',
  },
  wallpaperGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  wallpaperTile: {
    width: '31%',
    minWidth: 96,
    flexGrow: 1,
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  wallpaperTileMobile: {
    width: '47%',
    minWidth: 120,
  },
  wallpaperImportTile: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  wallpaperImportPreview: {
    alignItems: 'center',
  },
  wallpaperPreviewBox: {
    height: 64,
    position: 'relative',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  wallpaperRemoveBtn: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 18,
    height: 18,
    borderRadius: radii.full,
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmingSection: {
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  dimmingPillsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dimmingPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmingPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  miniBubblesWrap: {
    gap: 5,
  },
  miniBubblePeer: {
    width: '56%',
    height: 11,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  miniBubbleMine: {
    width: '62%',
    height: 11,
    borderRadius: 6,
    alignSelf: 'flex-end',
  },
  wallpaperCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wallpaperMeta: {
    paddingHorizontal: 9,
    paddingVertical: 7,
    gap: 1,
  },
  wallpaperLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  wallpaperSub: {
    fontSize: 10,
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
});
