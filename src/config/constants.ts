import type { CurrencyCode } from '../types/models';

export const APP_NAME = 'FairShare';
export const APP_TAGLINE = 'Split expenses. Not friendships.';
export const INVITE_BASE_URL = 'https://fairshare.app/join';
export const SUPPORT_EMAIL = 'support@fairshare.app';

// TODO: Replace with actual store URLs after app submission
export const APP_STORE_URL = 'https://apps.apple.com/app/fairshare';
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.fairshare';

export const FOUNDING_MEMBER_LIMIT = 500;
export const SHARE_CODE_LENGTH = 8;

export const CURRENCIES: Record<CurrencyCode, { symbol: string; name: string; decimals: number }> = {
  USD: { symbol: '$', name: 'US Dollar', decimals: 2 },
  EUR: { symbol: '\u20AC', name: 'Euro', decimals: 2 },
  GBP: { symbol: '\u00A3', name: 'British Pound', decimals: 2 },
  INR: { symbol: '\u20B9', name: 'Indian Rupee', decimals: 2 },
  AUD: { symbol: 'A$', name: 'Australian Dollar', decimals: 2 },
  CAD: { symbol: 'C$', name: 'Canadian Dollar', decimals: 2 },
  JPY: { symbol: '\u00A5', name: 'Japanese Yen', decimals: 0 },
  SGD: { symbol: 'S$', name: 'Singapore Dollar', decimals: 2 },
};

// Set to true to bypass auth and go straight to MainTabs with a mock user
export const DEV_SKIP_AUTH = __DEV__;

export const FEATURE_FLAGS = {
  enableGoogleAuth: true,
  enableAppleAuth: true,
  enableEmailAuth: true,
  enableCSVImport: true,
  enablePushNotifications: true,
};

// Common group emojis for the emoji picker
export const GROUP_EMOJIS = [
  '👥', '🏠', '✈️', '🍕', '🎉', '💼', '🎓', '❤️', '🏖️', '🚗',
  '🎮', '🏋️', '🎵', '📚', '🛒', '🍺', '⚽', '🎬', '🏡', '🌍',
];
