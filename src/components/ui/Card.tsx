import React from 'react';
import { Pressable, View, StyleSheet, type ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { theme } from '@/config/theme';
import { useColors, useIsDark } from '@/hooks/useColors';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface CardProps {
  children: React.ReactNode;
  elevated?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export function Card({ children, elevated = false, onPress, style }: CardProps) {
  const colors = useColors();
  const isDark = useIsDark();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (onPress) {
      scale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
    }
  };

  const handlePressOut = () => {
    if (onPress) {
      scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    }
  };

  const cardStyle: ViewStyle = {
    backgroundColor: elevated
      ? colors.surfaceElevated
      : colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: theme.spacing.lg,
    ...(isDark ? {} : theme.shadows.card),
  };

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[animatedStyle, cardStyle, style]}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <Animated.View style={[animatedStyle, cardStyle, style]}>
      {children}
    </Animated.View>
  );
}

export default Card;
