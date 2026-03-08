import React, { useEffect } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/config/theme';
import { useColors } from '@/hooks/useColors';

type SkeletonVariant = 'text' | 'card' | 'avatar' | 'custom';

interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

const variantDefaults: Record<SkeletonVariant, { width: number | string; height: number; borderRadius: number }> = {
  text: { width: '100%', height: 16, borderRadius: 8 },
  card: { width: '100%', height: 120, borderRadius: theme.radius.lg },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  custom: { width: '100%', height: 40, borderRadius: theme.radius.sm },
};

export function LoadingSkeleton({
  variant = 'text',
  width,
  height,
  borderRadius,
  style,
}: LoadingSkeletonProps) {
  const colors = useColors();
  const shimmerPosition = useSharedValue(-1);

  useEffect(() => {
    shimmerPosition.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
      -1,
      false,
    );
  }, []);

  const defaults = variantDefaults[variant];
  const finalWidth = width ?? defaults.width;
  const finalHeight = height ?? defaults.height;
  const finalRadius = borderRadius ?? defaults.borderRadius;

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(
          shimmerPosition.value,
          [-1, 1],
          [-200, 200],
        ),
      },
    ],
  }));

  return (
    <View
      style={[
        {
          width: finalWidth as number,
          height: finalHeight,
          borderRadius: finalRadius,
          backgroundColor: colors.surface,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View style={[{ width: 200, height: '100%' }, shimmerStyle]}>
        <LinearGradient
          colors={[
            'transparent',
            'rgba(255,255,255,0.05)',
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </View>
  );
}

export default LoadingSkeleton;
