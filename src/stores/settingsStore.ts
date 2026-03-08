import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CurrencyCode } from '@/types/models';
import type { ThemeMode } from '@/config/theme';

interface SettingsState {
  themeMode: ThemeMode;
  defaultCurrency: CurrencyCode;
  notificationsEnabled: boolean;

  setThemeMode: (mode: ThemeMode) => void;
  setDefaultCurrency: (currency: CurrencyCode) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'dark',
      defaultCurrency: 'USD',
      notificationsEnabled: true,

      setThemeMode: (mode) => set({ themeMode: mode }),
      setDefaultCurrency: (currency) => set({ defaultCurrency: currency }),
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
    }),
    {
      name: 'fairshare-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
