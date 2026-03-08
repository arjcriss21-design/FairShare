import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { useAuthStore } from '@/stores/authStore';
import { useGroupStore } from '@/stores/groupStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { APP_STORE_URL, SUPPORT_EMAIL, CURRENCIES } from '@/config/constants';
import { copyToClipboard } from '@/utils/sharing';
import { pickCSVFile, uploadAndImport } from '@/services/splitwiseImport';
import type { CurrencyCode } from '@/types/models';
import type { ThemeMode } from '@/config/theme';
import type { MainTabScreenProps } from '@/navigation/types';

interface SettingsRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  label: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
}

function SettingsRow({ icon, iconColor, label, value, onPress, danger, colors, styles }: SettingsRowProps) {
  return (
    <Pressable style={styles.settingsRow} onPress={onPress}>
      <View style={[styles.settingsIcon, { backgroundColor: (iconColor ?? colors.text.tertiary) + '20' }]}>
        <Ionicons name={icon} size={18} color={iconColor ?? colors.text.tertiary} />
      </View>
      <Text style={[styles.settingsLabel, danger && { color: theme.colors.error }]}>{label}</Text>
      {value ? (
        <Text style={styles.settingsValue}>{value}</Text>
      ) : (
        <Ionicons name="chevron-forward" size={16} color={colors.text.tertiary} />
      )}
    </Pressable>
  );
}

export function ProfileScreen({ navigation }: MainTabScreenProps<'Profile'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const groups = useGroupStore((s) => s.groups);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const defaultCurrency = useSettingsStore((s) => s.defaultCurrency);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const setDefaultCurrency = useSettingsStore((s) => s.setDefaultCurrency);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const [isImporting, setIsImporting] = useState(false);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  const handleShareApp = async () => {
    const shareText =
      'Check out FairShare — the free expense-splitting app. No limits, no ads!\n\n' +
      'Download: https://fairshare.app';
    await copyToClipboard(shareText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied!', 'Share link copied to clipboard.');
  };

  const handleRateUs = async () => {
    await Linking.openURL(APP_STORE_URL);
  };

  const handleSupport = async () => {
    await Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
  };

  const handleImportSplitwise = async () => {
    if (groups.length === 0) {
      Alert.alert('No Groups', 'Create a group first to import expenses into.');
      return;
    }

    const file = await pickCSVFile();
    if (!file) return;

    // Let user pick which group to import into
    const groupButtons = groups.map((g) => ({
      text: `${g.emoji} ${g.name}`,
      onPress: () => startImport(file, g.id),
    }));
    groupButtons.push({ text: 'Cancel', onPress: () => {} });

    Alert.alert('Import to which group?', `File: ${file.name}`, groupButtons);
  };

  const startImport = (file: { uri: string; name: string }, groupId: string) => {
    setIsImporting(true);
    uploadAndImport(
      file,
      groupId,
      (processed, total) => {
        // Progress updates happen silently; could add a progress indicator later
      },
      () => {
        setIsImporting(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Import Complete', 'Your Splitwise expenses have been imported.');
      },
      (message) => {
        setIsImporting(false);
        Alert.alert('Import Failed', message);
      },
    );
  };

  const handleUpgradePro = () => {
    navigation.getParent()?.navigate('Paywall');
  };

  const handleDeleteAccount = () => {
    navigation.getParent()?.navigate('DeleteAccount');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        {/* User Info */}
        <View style={styles.userInfo}>
          <Avatar name={user?.displayName ?? 'User'} uri={user?.avatarUrl} size="xl" />
          <Text style={styles.userName}>{user?.displayName ?? 'User'}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
        </View>

        {/* Pro Status Card */}
        {user?.isEarlyAdopter ? (
          <Card style={styles.proCard}>
            <View style={styles.proHeader}>
              <Text style={styles.proEmoji}>{'✨'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.proTitle}>Founding Member</Text>
                <Text style={styles.proSubtitle}>Pro features free forever</Text>
              </View>
            </View>
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>PRO</Text>
            </View>
          </Card>
        ) : user?.isPro ? (
          <Card style={styles.proCard}>
            <View style={styles.proHeader}>
              <Text style={styles.proEmoji}>{'⭐'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.proTitle}>FairShare Pro</Text>
                <Text style={styles.proSubtitle}>
                  {user.proExpiresAt ? `Expires ${new Date(user.proExpiresAt).toLocaleDateString()}` : 'Active'}
                </Text>
              </View>
            </View>
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>PRO</Text>
            </View>
          </Card>
        ) : (
          <Card style={styles.proCard} onPress={handleUpgradePro}>
            <View style={styles.proHeader}>
              <Text style={styles.proEmoji}>{'🚀'}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.proTitle}>Upgrade to Pro</Text>
                <Text style={styles.proSubtitle}>Multi-currency, analytics, and more</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.text.tertiary} />
            </View>
          </Card>
        )}

        {/* Settings */}
        <Text style={styles.sectionLabel}>PREFERENCES</Text>
        <View style={styles.settingsGroup}>
          <SettingsRow
            icon="cash-outline"
            iconColor={theme.colors.brand.secondary}
            label="Default Currency"
            value={`${CURRENCIES[defaultCurrency].symbol} ${defaultCurrency}`}
            colors={colors}
            styles={styles}
            onPress={() => {
              const currencyKeys = Object.keys(CURRENCIES) as CurrencyCode[];
              Alert.alert(
                'Default Currency',
                'Choose your default currency',
                currencyKeys.map((code) => ({
                  text: `${CURRENCIES[code].symbol} ${code} — ${CURRENCIES[code].name}`,
                  onPress: () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setDefaultCurrency(code);
                  },
                })),
              );
            }}
          />
          <SettingsRow
            icon="moon-outline"
            iconColor={theme.colors.info}
            label="Appearance"
            value={themeMode === 'dark' ? 'Dark' : themeMode === 'light' ? 'Light' : 'System'}
            colors={colors}
            styles={styles}
            onPress={() => {
              const modes: { label: string; value: ThemeMode }[] = [
                { label: 'Dark', value: 'dark' },
                { label: 'Light', value: 'light' },
                { label: 'System', value: 'system' },
              ];
              Alert.alert(
                'Appearance',
                'Choose your theme',
                modes.map((m) => ({
                  text: m.label,
                  onPress: () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setThemeMode(m.value);
                  },
                })),
              );
            }}
          />
          <SettingsRow
            icon="notifications-outline"
            iconColor={theme.colors.warning}
            label="Notifications"
            value={notificationsEnabled ? 'On' : 'Off'}
            colors={colors}
            styles={styles}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setNotificationsEnabled(!notificationsEnabled);
            }}
          />
        </View>

        <Text style={styles.sectionLabel}>DATA</Text>
        <View style={styles.settingsGroup}>
          <SettingsRow
            icon="swap-horizontal-outline"
            iconColor={theme.colors.brand.primary}
            label={isImporting ? 'Importing...' : 'Import from Splitwise'}
            colors={colors}
            styles={styles}
            onPress={isImporting ? () => {} : handleImportSplitwise}
          />
        </View>

        <Text style={styles.sectionLabel}>SUPPORT</Text>
        <View style={styles.settingsGroup}>
          <SettingsRow
            icon="share-outline"
            iconColor={theme.colors.brand.secondary}
            label="Share FairShare"
            colors={colors}
            styles={styles}
            onPress={handleShareApp}
          />
          <SettingsRow
            icon="star-outline"
            iconColor={theme.colors.warning}
            label="Rate Us"
            colors={colors}
            styles={styles}
            onPress={handleRateUs}
          />
          <SettingsRow
            icon="mail-outline"
            iconColor={theme.colors.info}
            label="Contact Support"
            colors={colors}
            styles={styles}
            onPress={handleSupport}
          />
        </View>

        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.settingsGroup}>
          <SettingsRow
            icon="log-out-outline"
            iconColor={colors.text.secondary}
            label="Sign Out"
            colors={colors}
            styles={styles}
            onPress={handleSignOut}
          />
          <SettingsRow
            icon="trash-outline"
            iconColor={theme.colors.error}
            label="Delete Account"
            colors={colors}
            styles={styles}
            onPress={handleDeleteAccount}
            danger
          />
        </View>

        {/* App Version */}
        <Text style={styles.version}>FairShare v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingVertical: theme.spacing.lg,
  },
  headerTitle: {
    ...theme.text.h1,
    color: colors.text.primary,
  },
  userInfo: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  userName: {
    ...theme.text.h2,
    color: colors.text.primary,
    marginTop: theme.spacing.lg,
  },
  userEmail: {
    ...theme.text.bodySmall,
    color: colors.text.secondary,
    marginTop: theme.spacing.xs,
  },
  proCard: {
    marginHorizontal: theme.screen.paddingHorizontal,
    marginBottom: theme.spacing.xxl,
  },
  proHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  proEmoji: {
    fontSize: 28,
  },
  proTitle: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
  },
  proSubtitle: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  proBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: theme.colors.brand.primary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radius.sm,
  },
  proBadgeText: {
    ...theme.text.label,
    color: theme.colors.white,
    fontSize: 10,
  },
  sectionLabel: {
    ...theme.text.label,
    color: colors.text.tertiary,
    paddingHorizontal: theme.screen.paddingHorizontal,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  settingsGroup: {
    marginHorizontal: theme.screen.paddingHorizontal,
    backgroundColor: colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: theme.spacing.xl,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  settingsIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsLabel: {
    ...theme.text.body,
    color: colors.text.primary,
    flex: 1,
  },
  settingsValue: {
    ...theme.text.bodySmall,
    color: colors.text.tertiary,
  },
  version: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
    paddingVertical: theme.spacing.xxl,
  },
});
