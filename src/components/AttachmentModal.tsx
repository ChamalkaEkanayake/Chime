import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import type { LocationData, SharedContactData, User } from '@/types/chat';

export type AttachmentPickerStep = 'menu' | 'location' | 'contact';

const PRESET_LOCATIONS: LocationData[] = [
  {
    name: 'Galle Face Green',
    address: 'Colombo 03, Western Province',
    latitude: 6.9271,
    longitude: 79.8448,
  },
  {
    name: 'Kandy City Centre',
    address: 'Sri Dalada Veediya, Kandy',
    latitude: 7.2914,
    longitude: 80.635,
  },
  {
    name: 'Galle Dutch Fort',
    address: 'Church St, Galle 80000',
    latitude: 6.0267,
    longitude: 80.217,
  },
  {
    name: 'Nugegoda Super Market',
    address: 'High Level Rd, Nugegoda',
    latitude: 6.8649,
    longitude: 79.8997,
  },
];

interface AttachmentModalProps {
  visible: boolean;
  users: User[];
  onClose: () => void;
  onPickGallery: () => void;
  onPickDocument: () => void;
  onSendLocation: (location: LocationData) => void;
  onSendContact: (contact: SharedContactData) => void;
}

export function AttachmentModal({
  visible,
  users,
  onClose,
  onPickGallery,
  onPickDocument,
  onSendLocation,
  onSendContact,
}: AttachmentModalProps) {
  const { colors, isDark } = useTheme();
  const glass = getGlassTokens(isDark);

  const [step, setStep] = useState<AttachmentPickerStep>('menu');
  const [contactQuery, setContactQuery] = useState('');
  const [placeName, setPlaceName] = useState(PRESET_LOCATIONS[0].name);
  const [placeAddress, setPlaceAddress] = useState(PRESET_LOCATIONS[0].address);
  const [coords, setCoords] = useState({
    latitude: PRESET_LOCATIONS[0].latitude,
    longitude: PRESET_LOCATIONS[0].longitude,
  });
  const [locating, setLocating] = useState(false);

  const filteredContacts = useMemo(() => {
    const q = contactQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
    );
  }, [users, contactQuery]);

  if (!visible) return null;

  const handleUseCurrentGps = () => {
    if (
      Platform.OS !== 'web' ||
      typeof navigator === 'undefined' ||
      !navigator.geolocation
    ) {
      setPlaceName('Current Location');
      setPlaceAddress('Colombo, Sri Lanka (approx.)');
      setCoords({ latitude: 6.9271, longitude: 79.8612 });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        setPlaceName('Current Location');
        setPlaceAddress(`${lat}, ${lng}`);
        setCoords({ latitude: lat, longitude: lng });
      },
      () => {
        setLocating(false);
        setPlaceName('Current Location');
        setPlaceAddress('Colombo, Sri Lanka (approx.)');
        setCoords({ latitude: 6.9271, longitude: 79.8612 });
      },
      { timeout: 6000 }
    );
  };

  const handleConfirmLocation = () => {
    onSendLocation({
      name: placeName.trim() || 'Shared Location',
      address:
        placeAddress.trim() ||
        `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`,
      latitude: coords.latitude,
      longitude: coords.longitude,
    });
    onClose();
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
          onPress={() => {}}
          style={[
            styles.card,
            step === 'menu' ? styles.menuCard : styles.pickerCard,
            glassShadow,
            glassWebBlur,
            {
              backgroundColor: glass.modalBg,
              borderColor: glass.cardBorder,
            },
          ]}
        >
          {step === 'menu' && (
            <>
              <View style={styles.menuHeader}>
                <Text style={[styles.menuTitle, { color: colors.text }]}>
                  Share Attachment
                </Text>
                <Pressable onPress={onClose} hitSlop={8}>
                  <Ionicons
                    name="close"
                    size={20}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>

              <View style={styles.grid}>
                <Pressable
                  onPress={() => {
                    onClose();
                    onPickGallery();
                  }}
                  style={({ pressed }) => [
                    styles.gridItem,
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={['#F8B88E', '#FA7A58']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.tileCircle}
                  >
                    <Ionicons name="images-outline" size={24} color="#FFFFFF" />
                  </LinearGradient>
                  <Text style={[styles.tileLabel, { color: colors.text }]}>
                    Gallery
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep('location')}
                  style={({ pressed }) => [
                    styles.gridItem,
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={['#3AD29F', '#1E9B6C']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.tileCircle}
                  >
                    <Ionicons
                      name="location-outline"
                      size={24}
                      color="#FFFFFF"
                    />
                  </LinearGradient>
                  <Text style={[styles.tileLabel, { color: colors.text }]}>
                    Location
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep('contact')}
                  style={({ pressed }) => [
                    styles.gridItem,
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={['#56B4F9', '#2E7DE1']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.tileCircle}
                  >
                    <Ionicons name="person-outline" size={24} color="#FFFFFF" />
                  </LinearGradient>
                  <Text style={[styles.tileLabel, { color: colors.text }]}>
                    Contact
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    onClose();
                    onPickDocument();
                  }}
                  style={({ pressed }) => [
                    styles.gridItem,
                    { opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <LinearGradient
                    colors={['#9575F9', '#6746D8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.tileCircle}
                  >
                    <Ionicons
                      name="document-text-outline"
                      size={24}
                      color="#FFFFFF"
                    />
                  </LinearGradient>
                  <Text style={[styles.tileLabel, { color: colors.text }]}>
                    Document
                  </Text>
                </Pressable>
              </View>
            </>
          )}

          {step === 'location' && (
            <>
              <View
                style={[styles.subHeader, { borderBottomColor: glass.cardBorder }]}
              >
                <Pressable onPress={() => setStep('menu')} hitSlop={8}>
                  <Ionicons name="arrow-back" size={20} color={colors.text} />
                </Pressable>
                <Text style={[styles.menuTitle, { color: colors.text }]}>
                  Share Location
                </Text>
                <Pressable onPress={onClose} hitSlop={8}>
                  <Ionicons
                    name="close"
                    size={20}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.subBody}
                keyboardShouldPersistTaps="handled"
              >
                <Pressable
                  onPress={handleUseCurrentGps}
                  disabled={locating}
                  style={({ pressed }) => [
                    styles.gpsBtn,
                    glassWebSubtleBlur,
                    {
                      backgroundColor: glass.pillActiveBg,
                      borderColor: glass.pillActiveBorder,
                      opacity: locating || pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  {locating ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons
                      name="navigate-outline"
                      size={16}
                      color={colors.primary}
                    />
                  )}
                  <Text style={[styles.gpsBtnText, { color: colors.primary }]}>
                    {locating
                      ? 'Detecting location...'
                      : 'Use Current GPS Location'}
                  </Text>
                </Pressable>

                <Text
                  style={[styles.sectionHint, { color: colors.textSecondary }]}
                >
                  Quick Places
                </Text>
                <View style={styles.presetList}>
                  {PRESET_LOCATIONS.map((loc) => {
                    const active = placeName === loc.name;
                    return (
                      <Pressable
                        key={loc.name}
                        onPress={() => {
                          setPlaceName(loc.name);
                          setPlaceAddress(loc.address);
                          setCoords({
                            latitude: loc.latitude,
                            longitude: loc.longitude,
                          });
                        }}
                        style={[
                          styles.presetChip,
                          {
                            backgroundColor: active
                              ? glass.pillActiveBg
                              : glass.pillBg,
                            borderColor: active
                              ? glass.pillActiveBorder
                              : glass.cardBorder,
                          },
                        ]}
                      >
                        <Ionicons
                          name="location"
                          size={13}
                          color={active ? colors.primary : colors.textSecondary}
                        />
                        <Text
                          style={[
                            styles.presetChipText,
                            {
                              color: active ? colors.primary : colors.text,
                            },
                          ]}
                        >
                          {loc.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.field}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                  >
                    Place Name
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: glass.inputBg,
                        borderColor: glass.cardBorder,
                      },
                    ]}
                  >
                    <TextInput
                      value={placeName}
                      onChangeText={setPlaceName}
                      placeholder="Location title"
                      placeholderTextColor={colors.textMuted}
                      style={[styles.input, { color: colors.text }]}
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text
                    style={[styles.fieldLabel, { color: colors.textSecondary }]}
                  >
                    Address / Note
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: glass.inputBg,
                        borderColor: glass.cardBorder,
                      },
                    ]}
                  >
                    <TextInput
                      value={placeAddress}
                      onChangeText={setPlaceAddress}
                      placeholder="Street or city"
                      placeholderTextColor={colors.textMuted}
                      style={[styles.input, { color: colors.text }]}
                    />
                  </View>
                </View>

                <Pressable
                  onPress={handleConfirmLocation}
                  style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
                >
                  <LinearGradient
                    colors={[colors.peachStart, colors.peachEnd]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.sendLocBtn}
                  >
                    <Ionicons name="location" size={16} color="#FFFFFF" />
                    <Text style={styles.sendLocText}>Send Location</Text>
                  </LinearGradient>
                </Pressable>
              </ScrollView>
            </>
          )}

          {step === 'contact' && (
            <>
              <View
                style={[styles.subHeader, { borderBottomColor: glass.cardBorder }]}
              >
                <Pressable onPress={() => setStep('menu')} hitSlop={8}>
                  <Ionicons name="arrow-back" size={20} color={colors.text} />
                </Pressable>
                <Text style={[styles.menuTitle, { color: colors.text }]}>
                  Share Contact
                </Text>
                <Pressable onPress={onClose} hitSlop={8}>
                  <Ionicons
                    name="close"
                    size={20}
                    color={colors.textSecondary}
                  />
                </Pressable>
              </View>

              <View
                style={[
                  styles.searchBox,
                  {
                    backgroundColor: glass.inputBg,
                    borderColor: glass.cardBorder,
                  },
                ]}
              >
                <Ionicons name="search" size={17} color={colors.textMuted} />
                <TextInput
                  value={contactQuery}
                  onChangeText={setContactQuery}
                  placeholder="Search contact to share..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              <FlatList
                data={filteredContacts}
                keyExtractor={(item) => item.id}
                style={styles.contactList}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      onSendContact({
                        displayName: item.displayName,
                        username: item.username,
                        email: item.email,
                        avatarColor: item.avatarColor,
                      });
                      onClose();
                    }}
                    style={({ pressed }) => [
                      styles.contactRow,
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
                      size={40}
                    />
                    <View style={styles.contactText}>
                      <Text
                        style={[styles.contactName, { color: colors.text }]}
                      >
                        {item.displayName}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.contactMeta,
                          { color: colors.textSecondary },
                        ]}
                      >
                        @{item.username} • {item.email}
                      </Text>
                    </View>
                    <Ionicons
                      name="send-outline"
                      size={16}
                      color={colors.primary}
                    />
                  </Pressable>
                )}
              />
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: spacing.md,
    paddingBottom: 68,
  },
  card: {
    width: '100%',
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuCard: {
    maxWidth: 380,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  pickerCard: {
    maxWidth: 420,
    maxHeight: '78%',
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  gridItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  tileCircle: {
    width: 54,
    height: 54,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  subBody: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  gpsBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHint: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  presetList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 2,
  },
  inputBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    height: 40,
    justifyContent: 'center',
  },
  input: {
    fontSize: 14,
    outlineStyle: 'none',
  } as object,
  sendLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: radii.md,
    marginTop: 2,
  },
  sendLocText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
    height: 40,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  contactList: {
    flexGrow: 0,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contactText: {
    flex: 1,
    gap: 1,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '700',
  },
  contactMeta: {
    fontSize: 12,
  },
});
