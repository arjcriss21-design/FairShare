import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Button } from '@/components/ui/Button';
import { usePurchaseStore } from '@/stores/purchaseStore';
import type { RootStackScreenProps } from '@/navigation/types';
import type { PurchasesPackage } from 'react-native-purchases';

const PRO_FEATURES = [
  { icon: '💱', label: 'Multi-currency with live rates' },
  { icon: '📊', label: 'Spending analytics & insights' },
  { icon: '📸', label: 'Receipt scanning (coming soon)' },
  { icon: '🔄', label: 'Recurring expenses' },
  { icon: '📄', label: 'PDF & CSV export' },
];

function PackageOption({
  pkg,
  label,
  subtitle,
  highlight,
  onPress,
  styles,
}: {
  pkg?: PurchasesPackage;
  label: string;
  subtitle: string;
  highlight?: boolean;
  onPress: () => void;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <Pressable
      style={[styles.packageOption, highlight && styles.packageOptionHighlight]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      {highlight && (
        <View style={styles.popularBadge}>
          <Text style={styles.popularBadgeText}>MOST POPULAR</Text>
        </View>
      )}
      <View style={styles.packageContent}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.packageLabel, highlight && styles.packageLabelHighlight]}>
            {label}
          </Text>
          <Text style={styles.packageSubtitle}>{subtitle}</Text>
        </View>
        <Text style={[styles.packagePrice, highlight && styles.packagePriceHighlight]}>
          {pkg?.product?.priceString ?? '—'}
        </Text>
      </View>
    </Pressable>
  );
}

export function PaywallScreen({ navigation, route }: RootStackScreenProps<'Paywall'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const feature = route.params?.feature;
  const packages = usePurchaseStore((s) => s.packages);
  const isLoading = usePurchaseStore((s) => s.isLoading);
  const fetchPackages = usePurchaseStore((s) => s.fetchPackages);
  const purchasePackage = usePurchaseStore((s) => s.purchasePackage);
  const restorePurchases = usePurchaseStore((s) => s.restorePurchases);

  useEffect(() => {
    fetchPackages();
  }, []);

  const handlePurchase = async (pkg: PurchasesPackage) => {
    try {
      const success = await purchasePackage(pkg);
      if (success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Welcome to Pro!', 'You now have access to all Pro features.', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch {
      Alert.alert('Purchase Failed', 'Something went wrong. Please try again.');
    }
  };

  const handleRestore = async () => {
    const success = await restorePurchases();
    if (success) {
      Alert.alert('Restored!', 'Your Pro subscription has been restored.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } else {
      Alert.alert('No Purchases Found', 'We couldn\'t find any previous purchases to restore.');
    }
  };

  // Map packages by identifier
  const tripPass = packages.find((p) => p.product?.identifier?.includes('trip_pass'));
  const monthly = packages.find((p) => p.product?.identifier?.includes('monthly'));
  const annual = packages.find((p) => p.product?.identifier?.includes('annual'));
  const lifetime = packages.find((p) => p.product?.identifier?.includes('lifetime'));

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.text.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <LinearGradient
            colors={[...theme.colors.brand.gradient]}
            style={styles.proBadge}
          >
            <Text style={styles.proBadgeText}>PRO</Text>
          </LinearGradient>

          {feature ? (
            <Text style={styles.heroTitle}>
              Want to {feature}?
            </Text>
          ) : (
            <Text style={styles.heroTitle}>
              Upgrade to Pro
            </Text>
          )}
          <Text style={styles.heroSubtitle}>
            Go further with FairShare Pro.
          </Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          {PRO_FEATURES.map((f) => (
            <View key={f.label} style={styles.featureRow}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <Text style={styles.featureLabel}>{f.label}</Text>
            </View>
          ))}
        </View>

        {/* Packages */}
        {isLoading ? (
          <ActivityIndicator size="large" color={theme.colors.brand.primary} style={{ marginVertical: 40 }} />
        ) : (
          <View style={styles.packages}>
            <PackageOption
              pkg={tripPass}
              label="Trip Pass"
              subtitle="30 days — perfect for vacations"
              styles={styles}
              onPress={() => tripPass && handlePurchase(tripPass)}
            />
            <PackageOption
              pkg={annual}
              label="Annual"
              subtitle="Save 48% — best value"
              highlight
              styles={styles}
              onPress={() => annual && handlePurchase(annual)}
            />
            <PackageOption
              pkg={monthly}
              label="Monthly"
              subtitle="Cancel anytime"
              styles={styles}
              onPress={() => monthly && handlePurchase(monthly)}
            />
            <PackageOption
              pkg={lifetime}
              label="Lifetime"
              subtitle="Pay once, never again"
              styles={styles}
              onPress={() => lifetime && handlePurchase(lifetime)}
            />
          </View>
        )}

        {/* Restore */}
        <Pressable onPress={handleRestore} style={styles.restoreButton}>
          <Text style={styles.restoreText}>Restore Purchase</Text>
        </Pressable>

        {/* Legal */}
        <Text style={styles.legalText}>
          Subscriptions auto-renew unless cancelled at least 24 hours before the end of the current period.
          Manage subscriptions in your device settings.
        </Text>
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
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingVertical: theme.spacing.md,
  },
  closeButton: {
    padding: theme.spacing.xs,
  },
  scroll: {
    padding: theme.screen.paddingHorizontal,
    paddingBottom: 60,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  proBadge: {
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.full,
    marginBottom: theme.spacing.xl,
  },
  proBadgeText: {
    ...theme.text.h2,
    color: theme.colors.white,
    letterSpacing: 2,
  },
  heroTitle: {
    ...theme.text.h1,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  heroSubtitle: {
    ...theme.text.body,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  features: {
    backgroundColor: colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  featureIcon: {
    fontSize: 20,
  },
  featureLabel: {
    ...theme.text.body,
    color: colors.text.primary,
  },
  packages: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  packageOption: {
    backgroundColor: colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: theme.spacing.xl,
    overflow: 'hidden',
  },
  packageOptionHighlight: {
    borderColor: theme.colors.brand.primary,
    borderWidth: 2,
  },
  popularBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: theme.colors.brand.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 2,
    borderBottomLeftRadius: theme.radius.sm,
  },
  popularBadgeText: {
    ...theme.text.label,
    color: theme.colors.white,
    fontSize: 9,
  },
  packageContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  packageLabel: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
  },
  packageLabelHighlight: {
    color: theme.colors.brand.primary,
  },
  packageSubtitle: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  packagePrice: {
    ...theme.text.amount,
    color: colors.text.primary,
  },
  packagePriceHighlight: {
    color: theme.colors.brand.primary,
  },
  restoreButton: {
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
  },
  restoreText: {
    ...theme.text.bodySmall,
    color: colors.text.tertiary,
  },
  legalText: {
    ...theme.text.caption,
    color: colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: theme.spacing.lg,
  },
});
