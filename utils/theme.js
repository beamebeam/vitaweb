// Vita design tokens - light premium dashboard
// Blue carries primary information, orange flags attention, green confirms done.

import { Platform } from 'react-native';

export const colors = {
  // Surfaces
  screenBg: '#F4F6FB',
  cardBg: '#FFFFFF',
  cardBgWhite: '#FFFFFF',
  surfaceMuted: '#EEF2F9',
  surfaceSunken: '#E7EDF7',

  // Primary (blue) - legacy "green" names kept so existing screens stay wired
  green: '#1D4ED8',
  greenSoft: '#D7E5FF',
  greenBg: '#E8F0FE',

  // Attention (orange)
  brown: '#92400E',
  brownBg: '#FEF3C7',
  amber: '#C2410C',
  amberBg: '#FFEDD5',

  // Critical
  red: '#B91C1C',
  redBg: '#FEE2E2',
  success: '#15803D',
  successBg: '#DCFCE7',

  // Text
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textTertiary: '#5B6B80',
  textMuted: '#94A3B8',

  // Lines
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  // On-primary surfaces (hero cards)
  onPrimary: '#FFFFFF',
  onPrimaryMuted: 'rgba(255, 255, 255, 0.84)',
  onPrimaryTrack: 'rgba(255, 255, 255, 0.26)',

  // Hero
  heroBg: '#1D4ED8',
  heroBgDeep: '#163FA8',
  heroGradient: Platform.select({
    web: 'linear-gradient(135deg, #163FA8 0%, #1D4ED8 55%, #2456D8 100%)',
    default: undefined,
  }),

  overlay: 'rgba(15, 23, 42, 0.45)',
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  full: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  section: 32,
};

export const fontSize = {
  caption: 12,
  small: 13,
  body: 15,
  bodyLg: 16,
  h2: 20,
  h1: 26,
  hero: 40,
  display: 48,
};

const SYSTEM_FONT = Platform.select({
  web: "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif",
  default: undefined,
});

export const fontFamily = {
  heading: SYSTEM_FONT,
  body: SYSTEM_FONT,
};

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  raised: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 8,
  },
  nav: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 10,
  },
};
