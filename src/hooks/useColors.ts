import { useColorScheme } from 'react-native';
import { theme, getThemeColors } from '@/config/theme';
import { useSettingsStore } from '@/stores/settingsStore';
import type { ThemeColors } from '@/config/theme';

export function useColors(): ThemeColors {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const systemScheme = useColorScheme();

  if (themeMode === 'system') {
    return getThemeColors(systemScheme === 'light' ? 'light' : 'dark');
  }
  return getThemeColors(themeMode);
}

export function useIsDark(): boolean {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const systemScheme = useColorScheme();

  if (themeMode === 'system') {
    return systemScheme !== 'light';
  }
  return themeMode === 'dark';
}
