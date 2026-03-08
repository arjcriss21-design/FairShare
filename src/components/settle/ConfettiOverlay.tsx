import React, { useEffect } from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PARTICLE_COUNT = 30;
const DURATION = 1500;

const COLORS = [
  '#FF6B4A', '#00E5A0', '#3B82F6', '#FFBE0B', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F97316', '#06B6D4', '#EF4444',
];

interface ParticleProps {
  index: number;
  onComplete?: () => void;
}

function Particle({ index, onComplete }: ParticleProps) {
  const progress = useSharedValue(0);

  // Random angle for burst direction
  const angle = (index / PARTICLE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
  const distance = 120 + Math.random() * 180;
  const targetX = Math.cos(angle) * distance;
  const targetY = Math.sin(angle) * distance - 100; // Bias upward
  const size = 6 + Math.random() * 8;
  const color = COLORS[index % COLORS.length];
  const delay = Math.random() * 100;

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: DURATION, easing: Easing.out(Easing.cubic) }, (finished) => {
        if (finished && index === 0 && onComplete) {
          runOnJS(onComplete)();
        }
      }),
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      transform: [
        { translateX: targetX * t },
        { translateY: targetY * t + 200 * t * t }, // Gravity effect
        { scale: 1 - t * 0.6 },
        { rotate: `${t * 360 * (index % 2 === 0 ? 1 : -1)}deg` },
      ],
      opacity: 1 - t,
    };
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
}

interface ConfettiOverlayProps {
  visible: boolean;
  onComplete?: () => void;
}

export function ConfettiOverlay({ visible, onComplete }: ConfettiOverlayProps) {
  if (!visible) return null;

  return (
    <Animated.View style={styles.container} pointerEvents="none">
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <Particle key={i} index={i} onComplete={i === 0 ? onComplete : undefined} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  particle: {
    position: 'absolute',
  },
});
