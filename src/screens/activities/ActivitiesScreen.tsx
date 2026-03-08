import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { useActivityStore } from '@/stores/activityStore';
import { useGroupStore } from '@/stores/groupStore';
import { ActivityRow } from '@/components/activities/ActivityRow';
import { GroupFilterBar } from '@/components/activities/GroupFilterBar';
import { EmptyState } from '@/components/ui/EmptyState';
import type { RootStackParamList } from '@/navigation/types';
import type { ActivityItem } from '@/types/models';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export function ActivitiesScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();

  const {
    activities,
    isLoading,
    hasMore,
    filterGroupId,
    fetchActivities,
    loadMore,
    setFilterGroup,
  } = useActivityStore();

  const { groups } = useGroupStore();

  useEffect(() => {
    fetchActivities(null, true);
  }, []);

  const handleRefresh = useCallback(() => {
    fetchActivities(filterGroupId, true);
  }, [fetchActivities, filterGroupId]);

  const handleEndReached = useCallback(() => {
    if (!isLoading && hasMore) {
      loadMore();
    }
  }, [isLoading, hasMore, loadMore]);

  const handleActivityPress = useCallback((activity: ActivityItem) => {
    if (activity.expenseId) {
      navigation.navigate('ExpenseDetail', {
        expenseId: activity.expenseId,
        groupId: activity.groupId,
      });
    } else {
      navigation.navigate('GroupDetail', { groupId: activity.groupId });
    }
  }, [navigation]);

  const renderItem = useCallback(({ item }: { item: ActivityItem }) => (
    <ActivityRow activity={item} onPress={() => handleActivityPress(item)} />
  ), [handleActivityPress]);

  const renderSeparator = useCallback(() => (
    <View style={styles.separator} />
  ), [styles]);

  const renderFooter = useCallback(() => {
    if (!hasMore) return null;
    if (isLoading && activities.length > 0) {
      return (
        <View style={styles.footer}>
          <ActivityIndicator size="small" color={theme.colors.brand.primary} />
        </View>
      );
    }
    return null;
  }, [hasMore, isLoading, activities.length, styles]);

  const renderEmpty = useCallback(() => {
    if (isLoading) return null;
    return (
      <EmptyState
        icon={<Text style={{ fontSize: 48 }}>📋</Text>}
        title="No activity yet"
        subtitle="When you or your group members add expenses, settle up, or join groups, it'll show up here."
      />
    );
  }, [isLoading]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activity</Text>
      </View>

      {/* Group Filter Bar */}
      {groups.length > 0 && (
        <GroupFilterBar
          groups={groups}
          selectedGroupId={filterGroupId}
          onSelectGroup={setFilterGroup}
        />
      )}

      {/* Activity List */}
      <FlatList
        data={activities}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={renderSeparator}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && activities.length === 0}
            onRefresh={handleRefresh}
            tintColor={theme.colors.brand.primary}
          />
        }
        contentContainerStyle={activities.length === 0 ? styles.emptyContainer : undefined}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    header: {
      paddingHorizontal: theme.screen.paddingHorizontal,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.md,
    },
    headerTitle: {
      ...theme.text.h1,
      color: colors.text.primary,
    },
    separator: {
      height: 1,
      backgroundColor: colors.borderLight,
      marginLeft: 64,
    },
    footer: {
      paddingVertical: theme.spacing.xl,
      alignItems: 'center',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
    },
  });

export default ActivitiesScreen;
