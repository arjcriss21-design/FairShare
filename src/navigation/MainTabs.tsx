import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors, useIsDark } from '@/hooks/useColors';
import type { MainTabParamList } from './types';
import { HomeScreen } from '@/screens/home/HomeScreen';
import { GroupsScreen } from '@/screens/groups/GroupsScreen';
import { ActivitiesScreen } from '@/screens/activities/ActivitiesScreen';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabs() {
  const colors = useColors();
  const isDark = useIsDark();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: isDark ? colors.surface : theme.colors.lightNav.background,
          borderTopWidth: isDark ? 0 : 1,
          borderTopColor: isDark ? 'transparent' : theme.colors.lightNav.border,
          height: 88,
          paddingBottom: 28,
          paddingTop: 8,
        },
        tabBarActiveTintColor: isDark
          ? theme.colors.brand.primary
          : theme.colors.lightNav.active,
        tabBarInactiveTintColor: isDark
          ? colors.text.tertiary
          : theme.colors.lightNav.inactive,
        tabBarLabelStyle: {
          fontFamily: theme.fonts.bodyMedium,
          fontSize: 11,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Groups"
        component={GroupsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Activities"
        component={ActivitiesScreen}
        options={{
          tabBarLabel: 'Activity',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="pulse" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
