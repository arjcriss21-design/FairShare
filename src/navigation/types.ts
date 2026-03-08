import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

// Root stack (Auth vs Main)
export type RootStackParamList = {
  Welcome: undefined;
  Auth: { mode?: 'login' | 'signup' } | undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
  CreateGroup: undefined;
  AddExpense: { groupId: string; expenseId?: string };  // expenseId = edit mode
  ExpenseDetail: { expenseId: string; groupId: string; scrollToComments?: boolean };
  GroupDetail: { groupId: string };
  SettleUp: { groupId: string };
  DeleteAccount: undefined;
  Paywall: { feature?: string } | undefined;
};

// Bottom tabs — 4 tabs: Home, Groups, Activities, Profile
export type MainTabParamList = {
  Home: undefined;
  Groups: undefined;
  Activities: undefined;
  Profile: undefined;
};

// Screen prop types
export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> =
  BottomTabScreenProps<MainTabParamList, T>;
