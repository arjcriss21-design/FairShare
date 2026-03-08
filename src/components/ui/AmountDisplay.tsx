import React, { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withSpring,
  useDerivedValue,
} from 'react-native-reanimated';
import { theme } from '@/config/theme';
import { CURRENCIES } from '@/config/constants';
import type { CurrencyCode } from '@/types/models';

const AnimatedText = Animated.createAnimatedComponent(Text);

type AmountSize = 'sm' | 'md' | 'lg';

interface AmountDisplayProps {
  amount: number; // In cents
  currency?: CurrencyCode;
  size?: AmountSize;
  showSign?: boolean;
  animated?: boolean;
}

const sizeStyles: Record<AmountSize, { fontSize: number; lineHeight: number }> = {
  sm: { fontSize: 16, lineHeight: 22 },
  md: { fontSize: 24, lineHeight: 32 },
  lg: { fontSize: 36, lineHeight: 44 },
};

function getColor(amount: number): string {
  if (amount > 0) return theme.colors.money.positive;
  if (amount < 0) return theme.colors.money.negative;
  return theme.colors.money.neutral;
}

function formatAmount(cents: number, currency: CurrencyCode): string {
  const config = CURRENCIES[currency];
  const absAmount = Math.abs(cents) / Math.pow(10, config.decimals);
  return `${config.symbol}${absAmount.toFixed(config.decimals)}`;
}

export function AmountDisplay({
  amount,
  currency = 'USD',
  size = 'md',
  showSign = false,
  animated = true,
}: AmountDisplayProps) {
  const animatedAmount = useSharedValue(amount);

  useEffect(() => {
    if (animated) {
      animatedAmount.value = withSpring(amount, { damping: 20, stiffness: 100 });
    } else {
      animatedAmount.value = amount;
    }
  }, [amount, animated]);

  // For the non-animated case or the static display
  const sizeConfig = sizeStyles[size];
  const color = getColor(amount);
  const sign = showSign && amount > 0 ? '+' : amount < 0 ? '-' : '';
  const displayText = `${sign}${formatAmount(amount, currency)}`;

  return (
    <Text
      style={{
        fontFamily: theme.fonts.heading,
        fontSize: sizeConfig.fontSize,
        lineHeight: sizeConfig.lineHeight,
        color,
      }}
    >
      {displayText}
    </Text>
  );
}

export default AmountDisplay;
