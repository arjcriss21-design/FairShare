import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { useAuthStore } from '@/stores/authStore';
import type { RootStackParamList } from './types';
import { MainTabs } from './MainTabs';
import { WelcomeScreen } from '@/screens/auth/WelcomeScreen';
import { AuthScreen } from '@/screens/auth/AuthScreen';
import { CreateGroupScreen } from '@/screens/groups/CreateGroupScreen';
import { GroupDetailScreen } from '@/screens/groups/GroupDetailScreen';
import { AddExpenseScreen } from '@/screens/expenses/AddExpenseScreen';
import { ExpenseDetailScreen } from '@/screens/expenses/ExpenseDetailScreen';
import { SettleUpScreen } from '@/screens/settle/SettleUpScreen';
import { DeleteAccountScreen } from '@/screens/profile/DeleteAccountScreen';
import { PaywallScreen } from '@/screens/profile/PaywallScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function LoadingScreen() {
  const colors = useColors();
  const styles = createStyles(colors);

  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={theme.colors.brand.primary} />
    </View>
  );
}

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <Stack.Group>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="CreateGroup"
            component={CreateGroupScreen}
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen name="GroupDetail" component={GroupDetailScreen} />
          <Stack.Screen
            name="AddExpense"
            component={AddExpenseScreen}
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen name="ExpenseDetail" component={ExpenseDetailScreen} />
          <Stack.Screen name="SettleUp" component={SettleUpScreen} />
          <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
          <Stack.Screen
            name="Paywall"
            component={PaywallScreen}
            options={{ presentation: 'modal' }}
          />
        </Stack.Group>
      ) : (
        <Stack.Group>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Auth" component={AuthScreen} />
        </Stack.Group>
      )}
    </Stack.Navigator>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
