import { Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const theme = {
  // ─── COLORS ───────────────────────────────────────────────
  colors: {
    // Brand — Warm coral to electric mint gradient (distinctive, not generic)
    brand: {
      primary: '#FF6B4A',       // Warm coral — energy, action
      secondary: '#00E5A0',     // Electric mint — money, positive
      gradient: ['#FF6B4A', '#FF8F6B'] as const,  // Warm gradient
      gradientAlt: ['#00E5A0', '#00C9DB'] as const, // Cool gradient
    },

    // Semantic — Money colors
    money: {
      positive: '#00E5A0',      // You are owed (mint green)
      negative: '#FF4757',      // You owe (warm red)
      neutral: '#8B95A5',       // Settled / zero
    },

    // Dark theme (DEFAULT)
    dark: {
      bg: '#000000',             // True OLED black
      surface: '#111318',        // Card background
      surfaceElevated: '#1A1D24', // Elevated cards, modals
      surfaceHover: '#22262F',   // Pressed states
      border: '#2A2E37',
      borderLight: '#1E2128',
      text: {
        primary: '#FFFFFF',
        secondary: '#8B95A5',
        tertiary: '#555D6B',
      },
    },

    // Light theme — "WARM PAPER ELEGANCE"
    // NOT generic white. Warm cream backgrounds, deepened accents,
    // warm brown shadows. Feels like premium stationery, not a spreadsheet.
    light: {
      bg: '#FAF8F5',               // Warm cream (NOT pure white)
      surface: '#FFFFFF',           // Clean white cards float on cream
      surfaceElevated: '#FFFFFF',
      surfaceHover: '#F5F0EB',     // Slightly darker cream for pressed states
      border: '#E8E0D8',           // Warm border (NOT cool gray)
      borderLight: '#F0EBE5',      // Barely visible warm divider
      text: {
        primary: '#2C2520',        // Warm near-black (NOT pure #000)
        secondary: '#7A7068',      // Warm gray
        tertiary: '#A89E95',       // Muted warm
      },
    },

    // Light mode accent overrides — deepened for warm backgrounds
    // These replace the brand colors when light mode is active.
    lightAccents: {
      primary: '#E8553A',          // Deeper coral (vs #FF6B4A in dark)
      secondary: '#00C78A',        // Deeper mint (vs #00E5A0 in dark)
      gradient: ['#E8553A', '#F0704E'] as const,
      gradientAlt: ['#00C78A', '#00AABF'] as const,
      error: '#E03B4A',           // Deeper red
      warning: '#E5A800',         // Gold (less neon)
    },

    // Light mode tinted backgrounds — for status cards, alerts, badges
    // Used instead of full gradient fills (which overwhelm on cream)
    lightTints: {
      coral: '#FFF0EC',            // Soft coral wash
      mint: '#E6FFF5',             // Soft mint wash
      warning: '#FFF8E6',          // Soft gold wash
      error: '#FFF0EC',            // Soft red wash
    },

    // Light mode shadows — WARM brown shadows (NOT black/gray)
    lightShadows: {
      card: {
        shadowColor: '#8B7355',    // Warm brown
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 3,
      },
      elevated: {
        shadowColor: '#8B7355',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.10,
        shadowRadius: 24,
        elevation: 6,
      },
    },

    // Light mode navigation bar
    lightNav: {
      background: '#FFFFFF',
      border: '#E8E0D8',          // Subtle top border
      inactive: '#A89E95',        // Warm muted
      active: '#E8553A',          // Deepened coral
    },

    // System
    white: '#FFFFFF',
    black: '#000000',
    error: '#FF4757',
    warning: '#FFBE0B',
    info: '#3B82F6',
  },

  // ─── TYPOGRAPHY ─────────────────────────────────────────────
  fonts: {
    heading: 'SpaceGrotesk_700Bold',
    headingMedium: 'SpaceGrotesk_500Medium',
    body: 'DMSans_400Regular',
    bodyMedium: 'DMSans_500Medium',
    bodySemiBold: 'DMSans_600SemiBold',
    bodyBold: 'DMSans_700Bold',
    mono: 'SpaceGrotesk_400Regular',
  },

  text: {
    displayLarge: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 48, lineHeight: 56 },
    displayMedium: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 36, lineHeight: 44 },

    h1: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 28, lineHeight: 36 },
    h2: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 22, lineHeight: 30 },
    h3: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 18, lineHeight: 26 },

    body: { fontFamily: 'DMSans_400Regular', fontSize: 16, lineHeight: 24 },
    bodyMedium: { fontFamily: 'DMSans_500Medium', fontSize: 16, lineHeight: 24 },
    bodySemiBold: { fontFamily: 'DMSans_600SemiBold', fontSize: 16, lineHeight: 24 },
    bodySmall: { fontFamily: 'DMSans_400Regular', fontSize: 14, lineHeight: 20 },

    amount: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 24, lineHeight: 32 },
    amountSmall: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 16, lineHeight: 22 },

    label: { fontFamily: 'DMSans_500Medium', fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
    caption: { fontFamily: 'DMSans_400Regular', fontSize: 12, lineHeight: 16 },
  },

  // ─── SPACING ────────────────────────────────────────────────
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
  },

  // ─── RADIUS ─────────────────────────────────────────────────
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 28,
    full: 9999,
  },

  // ─── SHADOWS (light mode only) ─────────────────────────────
  shadows: {
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 3,
    },
    elevated: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.1,
      shadowRadius: 24,
      elevation: 6,
    },
  },

  // ─── LAYOUT ─────────────────────────────────────────────────
  screen: {
    paddingHorizontal: 20,
    maxWidth: Math.min(SCREEN_WIDTH, 428),
  },
} as const;

export type ThemeMode = 'dark' | 'light' | 'system';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  border: string;
  borderLight: string;
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
  };
}

export function getThemeColors(mode: 'dark' | 'light'): ThemeColors {
  return mode === 'dark' ? theme.colors.dark : theme.colors.light;
}

// ─── CATEGORY EMOJI MAP ─────────────────────────────────────
export const CATEGORIES = {
  food: { emoji: '🍕', label: 'Food' },
  drinks: { emoji: '🍺', label: 'Drinks' },
  groceries: { emoji: '🛒', label: 'Groceries' },
  transport: { emoji: '🚕', label: 'Transport' },
  accommodation: { emoji: '🏠', label: 'Accommodation' },
  entertainment: { emoji: '🎬', label: 'Entertainment' },
  shopping: { emoji: '🛍️', label: 'Shopping' },
  utilities: { emoji: '💡', label: 'Utilities' },
  rent: { emoji: '🏡', label: 'Rent' },
  travel: { emoji: '✈️', label: 'Travel' },
  health: { emoji: '💊', label: 'Health' },
  gifts: { emoji: '🎁', label: 'Gifts' },
  subscriptions: { emoji: '📱', label: 'Subscriptions' },
  other: { emoji: '📦', label: 'Other' },
} as const;

export type CategoryKey = keyof typeof CATEGORIES;
