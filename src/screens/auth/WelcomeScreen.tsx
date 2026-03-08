import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Dimensions,
  StyleSheet,
  type ListRenderItemInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  FadeInUp,
} from 'react-native-reanimated';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { APP_NAME, FOUNDING_MEMBER_LIMIT } from '@/config/constants';
import { Button } from '@/components/ui/Button';
import { supabase } from '@/config/supabase';
import type { RootStackScreenProps } from '@/navigation/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Slide {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
}

const staticSlides: Slide[] = [
  {
    id: '1',
    emoji: '🤝',
    title: 'Split expenses.\nNot friendships.',
    subtitle: 'Track who owes what — effortlessly',
  },
  {
    id: '2',
    emoji: '🔓',
    title: 'No limits.\nNo ads. No BS.',
    subtitle: 'Unlike other apps, the basics are actually free',
  },
];

export function WelcomeScreen({ navigation }: RootStackScreenProps<'Welcome'>) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = createStyles(colors);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [earlyAdopterCount, setEarlyAdopterCount] = useState<number | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    fetchEarlyAdopterCount();
  }, []);

  async function fetchEarlyAdopterCount() {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'early_adopter_count')
        .single();

      if (!error && data) {
        setEarlyAdopterCount(parseInt(data.value, 10));
      }
    } catch {
      // Fail silently — will show generic slide 3
    }
  }

  const slotsAvailable = earlyAdopterCount !== null && earlyAdopterCount < FOUNDING_MEMBER_LIMIT;

  const slides: Slide[] = [
    ...staticSlides,
    slotsAvailable
      ? {
          id: '3',
          emoji: '🎉',
          title: "You're early!",
          subtitle: `${earlyAdopterCount} of ${FOUNDING_MEMBER_LIMIT} founding member spots claimed.\nSign up now and get Pro features free. Forever.`,
        }
      : {
          id: '3',
          emoji: '🚀',
          title: 'Ready to split\nsmarter?',
          subtitle: 'Join thousands splitting expenses the fair way',
        },
  ];

  const handleGetStarted = () => {
    navigation.navigate('Auth', { mode: 'signup' });
  };

  const renderSlide = ({ item, index }: ListRenderItemInfo<Slide>) => (
    <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
      <Animated.Text
        entering={FadeInUp.delay(100).duration(500)}
        style={styles.emoji}
      >
        {item.emoji}
      </Animated.Text>
      <Animated.Text
        entering={FadeInUp.delay(200).duration(500)}
        style={styles.title}
      >
        {item.title}
      </Animated.Text>
      <Animated.Text
        entering={FadeInUp.delay(300).duration(500)}
        style={styles.subtitle}
      >
        {item.subtitle}
      </Animated.Text>
    </View>
  );

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index ?? 0);
    }
  }).current;

  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
      />

      {/* Dot indicators */}
      <View style={styles.dotsContainer}>
        {slides.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              index === currentIndex ? styles.dotActive : styles.dotInactive,
            ]}
          />
        ))}
      </View>

      {/* CTA */}
      <Animated.View
        entering={FadeInDown.delay(400).duration(500)}
        style={styles.ctaContainer}
      >
        <Button
          title={slotsAvailable && isLastSlide ? 'Claim My Founding Spot' : 'Get Started — It\'s Free'}
          onPress={handleGetStarted}
          size="lg"
          style={{ width: '100%' }}
        />

        <Text style={styles.loginText}>
          Already have an account?{' '}
          <Text
            style={styles.loginLink}
            onPress={() => navigation.navigate('Auth', { mode: 'login' })}
          >
            Log in
          </Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xxl,
  },
  emoji: {
    fontSize: 72,
    marginBottom: theme.spacing.xl,
  },
  title: {
    ...theme.text.displayMedium,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  subtitle: {
    ...theme.text.body,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  dotActive: {
    backgroundColor: theme.colors.brand.primary,
    width: 24,
  },
  dotInactive: {
    backgroundColor: colors.border,
  },
  ctaContainer: {
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingBottom: theme.spacing.xxl,
    alignItems: 'center',
  },
  loginText: {
    ...theme.text.bodySmall,
    color: colors.text.secondary,
    marginTop: theme.spacing.lg,
  },
  loginLink: {
    color: theme.colors.brand.primary,
    fontFamily: theme.fonts.bodySemiBold,
  },
});
