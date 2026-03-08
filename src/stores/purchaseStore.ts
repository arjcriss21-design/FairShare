import { create } from 'zustand';
import Purchases, {
  type PurchasesPackage,
  type CustomerInfo,
} from 'react-native-purchases';
import { DEV_SKIP_AUTH } from '@/config/constants';
import { ENTITLEMENT_ID, initRevenueCat } from '@/config/revenueCat';
import { useAuthStore } from './authStore';

interface PurchaseState {
  isPro: boolean;
  isEarlyAdopter: boolean;
  packages: PurchasesPackage[];
  isLoading: boolean;

  initialize: (userId?: string) => Promise<void>;
  fetchPackages: () => Promise<void>;
  purchasePackage: (pkg: PurchasesPackage) => Promise<boolean>;
  restorePurchases: () => Promise<boolean>;
  checkEntitlements: (customerInfo?: CustomerInfo) => boolean;
}

export const usePurchaseStore = create<PurchaseState>()((set, get) => ({
  isPro: false,
  isEarlyAdopter: false,
  packages: [],
  isLoading: false,

  initialize: async (userId?: string) => {
    if (DEV_SKIP_AUTH) {
      set({ isPro: true, isEarlyAdopter: true });
      return;
    }

    try {
      await initRevenueCat(userId);

      const customerInfo = await Purchases.getCustomerInfo();
      const isPro = get().checkEntitlements(customerInfo);

      // Also check if user is an early adopter from Supabase profile
      const user = useAuthStore.getState().user;
      const isEarlyAdopter = user?.isEarlyAdopter ?? false;

      set({
        isPro: isPro || isEarlyAdopter,
        isEarlyAdopter,
      });
    } catch (error) {
      console.error('Error initializing purchases:', error);
    }
  },

  fetchPackages: async () => {
    if (DEV_SKIP_AUTH) return;

    set({ isLoading: true });
    try {
      const offerings = await Purchases.getOfferings();
      const current = offerings.current;
      if (current) {
        set({ packages: current.availablePackages });
      }
    } catch (error) {
      console.error('Error fetching packages:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  purchasePackage: async (pkg) => {
    if (DEV_SKIP_AUTH) {
      set({ isPro: true });
      return true;
    }

    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      const isPro = get().checkEntitlements(customerInfo);
      set({ isPro });
      return isPro;
    } catch (error: any) {
      if (error.userCancelled) {
        return false;
      }
      console.error('Purchase error:', error);
      throw error;
    }
  },

  restorePurchases: async () => {
    if (DEV_SKIP_AUTH) {
      set({ isPro: true });
      return true;
    }

    try {
      const customerInfo = await Purchases.restorePurchases();
      const isPro = get().checkEntitlements(customerInfo);
      set({ isPro });
      return isPro;
    } catch (error) {
      console.error('Restore error:', error);
      return false;
    }
  },

  checkEntitlements: (customerInfo?: CustomerInfo) => {
    if (!customerInfo) return false;
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
  },
}));
