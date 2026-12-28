export type ThemeMode = 'light' | 'dark';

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
