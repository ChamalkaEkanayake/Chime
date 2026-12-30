import { Platform } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export type PresetWallpaperId =
  | 'default'
  | 'peach_glow'
  | 'warm_sunset'
  | 'peach_dots'
  | 'soft_grid'
  | 'diagonal_waves';

export type CustomWallpaperId = `custom_${string}`;

export type ChatWallpaperId = PresetWallpaperId | CustomWallpaperId;

export type WallpaperDimLevel = 'clear' | 'balanced' | 'deep';

export interface CustomWallpaper {
  id: CustomWallpaperId;
  uri: string;
  label: string;
  createdAt: string;
}

export interface ChatWallpaperOption {
  id: PresetWallpaperId;
  label: string;
  subtitle: string;
}

export const CHAT_WALLPAPERS: ChatWallpaperOption[] = [
  { id: 'default', label: 'Classic', subtitle: 'Clean solid canvas' },
  { id: 'peach_glow', label: 'Peach Glow', subtitle: 'Soft apricot mist' },
  { id: 'warm_sunset', label: 'Warm Sunset', subtitle: 'Coral peach fade' },
  { id: 'peach_dots', label: 'Polka Dots', subtitle: 'Minimal dot pattern' },
  { id: 'soft_grid', label: 'Soft Grid', subtitle: 'Warm fine lattice' },
  { id: 'diagonal_waves', label: 'Peach Waves', subtitle: 'Gentle flowing arcs' },
];

export interface ChimeColors {
  mode: ThemeMode;
  // Brand peach spectrum (matched to Chime logo)
  peachStart: string;
  peachEnd: string;
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  apricotDot: string;

  // Surfaces
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  chatCanvas: string;

  // Borders & dividers
  border: string;
  divider: string;

  // Typography
  text: string;
  textSecondary: string;
  textMuted: string;
  textOnPrimary: string;

  // Chat bubbles
  bubbleSentStart: string;
  bubbleSentEnd: string;
  bubbleSentText: string;
  bubbleSentMeta: string;
  bubbleReceived: string;
  bubbleReceivedBorder: string;
  bubbleReceivedText: string;
  bubbleReceivedMeta: string;

  // Status
  online: string;
  danger: string;
  dangerSoft: string;
  unreadBadge: string;
  unreadBadgeText: string;
  overlay: string;
}

export const lightColors: ChimeColors = {
  mode: 'light',
  peachStart: '#F8B88E',
  peachEnd: '#FA7A58',
  primary: '#F67D5C',
  primaryPressed: '#E66847',
  primarySoft: '#FFF0E8',
  apricotDot: '#F6BA7B',

  background: '#FFFDFB',
  surface: '#FFFFFF',
  surfaceElevated: '#FFF7F2',
  surfaceMuted: '#F7EFEA',
  chatCanvas: '#FBF5F0',

  border: '#EFE2DA',
  divider: '#F3E8E1',

  text: '#3B211A',
  textSecondary: '#735850',
  textMuted: '#A1877F',
  textOnPrimary: '#FFFFFF',

  bubbleSentStart: '#F89B75',
  bubbleSentEnd: '#F57251',
  bubbleSentText: '#FFFFFF',
  bubbleSentMeta: 'rgba(255, 255, 255, 0.85)',
  bubbleReceived: '#FFFFFF',
  bubbleReceivedBorder: '#EFE2DA',
  bubbleReceivedText: '#3B211A',
  bubbleReceivedMeta: '#9A8078',

  online: '#34C759',
  danger: '#D94336',
  dangerSoft: '#FDECEC',
  unreadBadge: '#FA7A58',
  unreadBadgeText: '#FFFFFF',
  overlay: 'rgba(59, 33, 26, 0.45)',
};

export const darkColors: ChimeColors = {
  mode: 'dark',
  peachStart: '#F4A278',
  peachEnd: '#E56D4E',
  primary: '#F08364',
  primaryPressed: '#D96D4F',
  primarySoft: '#34231D',
  apricotDot: '#F6BA7B',

  background: '#14100F',
  surface: '#1D1715',
  surfaceElevated: '#27201D',
  surfaceMuted: '#2B2320',
  chatCanvas: '#171210',

  border: '#342A26',
  divider: '#2B221F',

  text: '#FAF2ED',
  textSecondary: '#C8B4AC',
  textMuted: '#8F7B73',
  textOnPrimary: '#FFFFFF',

  bubbleSentStart: '#DF7A59',
  bubbleSentEnd: '#C85B3E',
  bubbleSentText: '#FFF8F4',
  bubbleSentMeta: 'rgba(255, 248, 244, 0.78)',
  bubbleReceived: '#28211E',
  bubbleReceivedBorder: '#382E2A',
  bubbleReceivedText: '#FAF2ED',
  bubbleReceivedMeta: '#9E8A82',

  online: '#4CD964',
  danger: '#F26B5E',
  dangerSoft: '#3B201E',
  unreadBadge: '#F08364',
  unreadBadgeText: '#FFFFFF',
  overlay: 'rgba(0, 0, 0, 0.65)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 26,
  full: 9999,
} as const;

export interface GlassSurfaceTokens {
  cardBg: string;
  cardBorder: string;
  elevatedBg: string;
  modalBg: string;
  pillBg: string;
  pillActiveBg: string;
  pillActiveBorder: string;
  headerBg: string;
  inputBg: string;
  bubbleReceivedBg: string;
  bubbleReceivedBorder: string;
  specularHighlight: string;
}

export const glassWebBlur: object | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(22px) saturate(165%)',
        WebkitBackdropFilter: 'blur(22px) saturate(165%)',
      } as object)
    : undefined;

export const glassWebSubtleBlur: object | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(14px) saturate(150%)',
        WebkitBackdropFilter: 'blur(14px) saturate(150%)',
      } as object)
    : undefined;

export const glassWebModalBackdropBlur: object | undefined =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(8px) saturate(125%)',
        WebkitBackdropFilter: 'blur(8px) saturate(125%)',
      } as object)
    : undefined;

export const glassShadow = {
  shadowColor: '#26110A',
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.1,
  shadowRadius: 24,
  elevation: 4,
} as const;

export function getGlassTokens(isDark: boolean): GlassSurfaceTokens {
  if (isDark) {
    return {
      cardBg: 'rgba(34, 26, 23, 0.62)',
      cardBorder: 'rgba(255, 205, 180, 0.16)',
      elevatedBg: 'rgba(48, 37, 33, 0.56)',
      modalBg: 'rgba(29, 22, 20, 0.84)',
      pillBg: 'rgba(255, 255, 255, 0.06)',
      pillActiveBg: 'rgba(240, 131, 100, 0.22)',
      pillActiveBorder: 'rgba(244, 162, 120, 0.48)',
      headerBg: 'rgba(24, 18, 16, 0.72)',
      inputBg: 'rgba(255, 255, 255, 0.07)',
      bubbleReceivedBg: 'rgba(44, 35, 32, 0.72)',
      bubbleReceivedBorder: 'rgba(255, 205, 180, 0.16)',
      specularHighlight: 'rgba(255, 225, 208, 0.12)',
    };
  }
  return {
    cardBg: 'rgba(255, 255, 255, 0.64)',
    cardBorder: 'rgba(255, 255, 255, 0.85)',
    elevatedBg: 'rgba(255, 248, 244, 0.58)',
    modalBg: 'rgba(255, 250, 247, 0.86)',
    pillBg: 'rgba(255, 255, 255, 0.48)',
    pillActiveBg: 'rgba(250, 122, 88, 0.15)',
    pillActiveBorder: 'rgba(250, 122, 88, 0.45)',
    headerBg: 'rgba(255, 251, 248, 0.74)',
    inputBg: 'rgba(255, 247, 242, 0.58)',
    bubbleReceivedBg: 'rgba(255, 255, 255, 0.76)',
    bubbleReceivedBorder: 'rgba(255, 255, 255, 0.90)',
    specularHighlight: 'rgba(255, 255, 255, 0.75)',
  };
}
