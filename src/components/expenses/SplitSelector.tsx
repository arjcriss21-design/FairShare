import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { Avatar } from '@/components/ui/Avatar';
import { formatCents } from '@/utils/currency';
import { getExactSplitDifference, getPercentageSplitDifference } from '@/utils/splitCalculator';
import type { GroupMember, CurrencyCode } from '@/types/models';

type SplitMethod = 'equal' | 'exact' | 'percentage';

interface SplitSelectorProps {
  totalCents: number;
  currency: CurrencyCode;
  members: GroupMember[];
  selectedMembers: string[];
  onToggleMember: (userId: string) => void;
  splitMethod: SplitMethod;
  onChangeSplitMethod: (method: SplitMethod) => void;
  exactAmounts: Record<string, number>;
  onChangeExactAmount: (userId: string, cents: number) => void;
  percentages: Record<string, number>;
  onChangePercentage: (userId: string, pct: number) => void;
}

export function SplitSelector({
  totalCents,
  currency,
  members,
  selectedMembers,
  onToggleMember,
  splitMethod,
  onChangeSplitMethod,
  exactAmounts,
  onChangeExactAmount,
  percentages,
  onChangePercentage,
}: SplitSelectorProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const selectedCount = selectedMembers.length;
  const perPerson = selectedCount > 0 ? Math.floor(totalCents / selectedCount) : 0;

  const exactDiff = getExactSplitDifference(totalCents, exactAmounts);
  const pctDiff = getPercentageSplitDifference(percentages);

  return (
    <View style={styles.container}>
      {/* Method Toggle */}
      <View style={styles.methodRow}>
        {(['equal', 'exact', 'percentage'] as SplitMethod[]).map((method) => (
          <Pressable
            key={method}
            onPress={() => onChangeSplitMethod(method)}
            style={[styles.methodButton, splitMethod === method && styles.methodButtonActive]}
          >
            <Text style={[styles.methodText, splitMethod === method && styles.methodTextActive]}>
              {method === 'percentage' ? '%' : method.charAt(0).toUpperCase() + method.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Validation Status */}
      {splitMethod === 'exact' && totalCents > 0 && (
        <View style={styles.validationRow}>
          {exactDiff === 0 ? (
            <>
              <Ionicons name="checkmark-circle" size={16} color={theme.colors.money.positive} />
              <Text style={[styles.validationText, { color: theme.colors.money.positive }]}>Splits match</Text>
            </>
          ) : exactDiff > 0 ? (
            <>
              <Ionicons name="alert-circle" size={16} color={theme.colors.warning} />
              <Text style={[styles.validationText, { color: theme.colors.warning }]}>
                {formatCents(exactDiff, currency)} remaining
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="close-circle" size={16} color={theme.colors.error} />
              <Text style={[styles.validationText, { color: theme.colors.error }]}>
                {formatCents(Math.abs(exactDiff), currency)} over
              </Text>
            </>
          )}
        </View>
      )}

      {splitMethod === 'percentage' && (
        <View style={styles.validationRow}>
          {pctDiff === 0 ? (
            <>
              <Ionicons name="checkmark-circle" size={16} color={theme.colors.money.positive} />
              <Text style={[styles.validationText, { color: theme.colors.money.positive }]}>Percentages total 100%</Text>
            </>
          ) : pctDiff > 0 ? (
            <>
              <Ionicons name="alert-circle" size={16} color={theme.colors.warning} />
              <Text style={[styles.validationText, { color: theme.colors.warning }]}>{pctDiff}% remaining</Text>
            </>
          ) : (
            <>
              <Ionicons name="close-circle" size={16} color={theme.colors.error} />
              <Text style={[styles.validationText, { color: theme.colors.error }]}>{Math.abs(pctDiff)}% over</Text>
            </>
          )}
        </View>
      )}

      {/* Member List */}
      {members.map((member) => {
        const isSelected = selectedMembers.includes(member.userId);
        return (
          <View key={member.userId} style={styles.memberRow}>
            <Pressable
              onPress={() => onToggleMember(member.userId)}
              style={styles.memberCheckbox}
            >
              <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                {isSelected && <Ionicons name="checkmark" size={14} color={theme.colors.white} />}
              </View>
              <Avatar name={member.displayName} uri={member.avatarUrl} size="sm" />
              <Text style={[styles.memberName, !isSelected && styles.memberNameDisabled]} numberOfLines={1}>
                {member.displayName}
              </Text>
            </Pressable>

            {isSelected && splitMethod === 'equal' && totalCents > 0 && (
              <Text style={styles.splitAmount}>{formatCents(perPerson, currency)}</Text>
            )}

            {isSelected && splitMethod === 'exact' && (
              <View style={styles.inputContainer}>
                <Text style={styles.inputPrefix}>{currency === 'USD' ? '$' : ''}</Text>
                <TextInput
                  style={styles.amountInput}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.text.tertiary}
                  value={exactAmounts[member.userId] ? (exactAmounts[member.userId] / 100).toFixed(2) : ''}
                  onChangeText={(text) => {
                    const val = parseFloat(text) || 0;
                    onChangeExactAmount(member.userId, Math.round(val * 100));
                  }}
                />
              </View>
            )}

            {isSelected && splitMethod === 'percentage' && (
              <View style={styles.percentageContainer}>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.amountInput}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.text.tertiary}
                    value={percentages[member.userId] ? String(percentages[member.userId]) : ''}
                    onChangeText={(text) => {
                      const val = parseFloat(text) || 0;
                      onChangePercentage(member.userId, val);
                    }}
                  />
                  <Text style={styles.inputSuffix}>%</Text>
                </View>
                {totalCents > 0 && percentages[member.userId] > 0 && (
                  <Text style={styles.pctAmount}>
                    {formatCents(Math.round((totalCents * percentages[member.userId]) / 100), currency)}
                  </Text>
                )}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    marginTop: theme.spacing.lg,
  },
  methodRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: theme.radius.md,
    padding: 3,
    marginBottom: theme.spacing.md,
  },
  methodButton: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    borderRadius: theme.radius.sm,
  },
  methodButtonActive: {
    backgroundColor: theme.colors.brand.primary,
  },
  methodText: {
    ...theme.text.bodySmall,
    color: colors.text.secondary,
    fontFamily: theme.fonts.bodySemiBold,
  },
  methodTextActive: {
    color: theme.colors.white,
  },
  validationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.xs,
  },
  validationText: {
    ...theme.text.bodySmall,
    fontFamily: theme.fonts.bodyMedium,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  memberCheckbox: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: theme.spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.colors.brand.primary,
    borderColor: theme.colors.brand.primary,
  },
  memberName: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
    flex: 1,
  },
  memberNameDisabled: {
    color: colors.text.tertiary,
  },
  splitAmount: {
    ...theme.text.amountSmall,
    color: colors.text.secondary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
    height: 36,
    minWidth: 90,
  },
  inputPrefix: {
    ...theme.text.bodySmall,
    color: colors.text.tertiary,
    marginRight: 2,
  },
  inputSuffix: {
    ...theme.text.bodySmall,
    color: colors.text.tertiary,
    marginLeft: 2,
  },
  amountInput: {
    ...theme.text.bodyMedium,
    color: colors.text.primary,
    flex: 1,
    textAlign: 'right',
    padding: 0,
  },
  percentageContainer: {
    alignItems: 'flex-end',
    gap: 2,
  },
  pctAmount: {
    ...theme.text.caption,
    color: colors.text.tertiary,
  },
});
