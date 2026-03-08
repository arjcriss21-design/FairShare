import Purchases from 'react-native-purchases';
import { Platform } from 'react-native';

// TODO: Replace with your RevenueCat API keys
const REVENUECAT_API_KEY_IOS = 'appl_XXXXXX';
const REVENUECAT_API_KEY_ANDROID = 'goog_XXXXXX';

export const PRODUCT_IDS = {
  TRIP_PASS: 'fairshare_trip_pass',
  PRO_MONTHLY: 'fairshare_pro_monthly',
  PRO_ANNUAL: 'fairshare_pro_annual',
  PRO_LIFETIME: 'fairshare_pro_lifetime',
} as const;

export const ENTITLEMENT_ID = 'pro';

export async function initRevenueCat(userId?: string) {
  const apiKey = Platform.OS === 'ios'
    ? REVENUECAT_API_KEY_IOS
    : REVENUECAT_API_KEY_ANDROID;

  Purchases.configure({ apiKey });

  if (userId) {
    await Purchases.logIn(userId);
  }
}

export async function checkProStatus(): Promise<boolean> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch {
    return false;
  }
}
