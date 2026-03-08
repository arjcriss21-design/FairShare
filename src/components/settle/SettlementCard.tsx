import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Avatar } from '@/components/ui/Avatar';
import { formatCents } from '@/utils/currency';
import type { SimplifiedDebt, CurrencyCode } from '@/types/models';

interface SettlementCardProps {
  debt: SimplifiedDebt;
  currency: CurrencyCode;
  currentUserId: string;
  onRecordPayment: (debt: SimplifiedDebt) => void;
  onRemind: (debt: SimplifiedDebt) => void;
}

export function SettlementCard({
  debt,
  currency,
  currentUserId,
  onRecordPayment,
  onRemind,
}: SettlementCardProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const isYouOwe = debt.from.userId === currentUserId;
  const isOwedToYou = debt.to.userId === currentUserId;
  const otherPerson = isYouOwe ? debt.to : debt.from;

  const handlePayUPI = async () => {
    const amount = (debt.amount / 100).toFixed(2);
    const url = `upi://pay?am=${amount}`;
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert('UPI Not Available', 'No UPI app found on this device.');
      }
    } catch {
      Alert.alert('Error', 'Could not open UPI app.');
    }
  };

  const handlePayPayPal = async () => {
    const url = 'https://paypal.me/';
    await Linking.openURL(url);
  };

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <Avatar name={otherPerson.displayName} uri={otherPerson.avatarUrl} size="lg" />
        <View style={styles.headerText}>
          {isYouOwe ? (
            <Text style={styles.description}>
              You owe <Text style={styles.personName}>{otherPerson.displayName}</Text>
            </Text>
          ) : isOwedToYou ? (
            <Text style={styles.description}>
              <Text style={styles.personName}>{otherPerson.displayName}</Text> owes you
            </Text>
          ) : (
            <Text style={styles.description}>
              <Text style={styles.personName}>{debt.from.displayName}</Text>
              {' owes '}
              <Text style={styles.personName}>{debt.to.displayName}</Text>
            </Text>
          )}
          <Text style={[styles.amount, { color: isYouOwe ? theme.colors.money.negative : theme.colors.money.positive }]}>
            {formatCents(debt.amount, currency)}
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <Pressable
          style={styles.actionButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onRecordPayment(debt);
          }}
        >
          <View style={[styles.actionIcon, { backgroundColor: theme.colors.brand.secondary + '20' }]}>
            <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.brand.secondary} />
          </View>
          <Text style={styles.actionLabel}>Record Cash</Text>
        </Pressable>

        <Pressable style={styles.actionButton} onPress={handlePayUPI}>
          <View style={[styles.actionIcon, { backgroundColor: theme.colors.info + '20' }]}>
            <Ionicons name="phone-portrait-outline" size={18} color={theme.colors.info} />
          </View>
          <Text style={styles.actionLabel}>UPI</Text>
        </Pressable>

        <Pressable style={styles.actionButton} onPress={handlePayPayPal}>
          <View style={[styles.actionIcon, { backgroundColor: '#0070BA20' }]}>
            <Ionicons name="logo-paypal" size={18} color="#0070BA" />
          </View>
          <Text style={styles.actionLabel}>PayPal</Text>
        </Pressable>

        {(isOwedToYou || (!isYouOwe && !isOwedToYou)) && (
          <Pressable
            style={styles.actionButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onRemind(debt);
            }}
          >
            <View style={[styles.actionIcon, { backgroundColor: theme.colors.warning + '20' }]}>
              <Ionicons name="notifications-outline" size={18} color={theme.colors.warning} />
            </View>
            <Text style={styles.actionLabel}>Remind</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  headerText: {
    flex: 1,
  },
  description: {
    ...theme.text.body,
    color: colors.text.secondary,
  },
  personName: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
  },
  amount: {
    ...theme.text.amount,
    marginTop: theme.spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    ...theme.text.caption,
    color: colors.text.tertiary,
  },
});
