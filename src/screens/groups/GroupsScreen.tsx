import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  Pressable,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '@/config/theme';
import type { ThemeColors } from '@/config/theme';
import { useColors } from '@/hooks/useColors';
import { useGroupStore } from '@/stores/groupStore';
import { useExpenseStore } from '@/stores/expenseStore';
import { useAuthStore } from '@/stores/authStore';
import { GroupCard } from '@/components/groups/GroupCard';
import { EmptyState } from '@/components/ui/EmptyState';
import type { MainTabScreenProps } from '@/navigation/types';
import type { Group } from '@/types/models';

export function GroupsScreen({ navigation }: MainTabScreenProps<'Groups'>) {
  const colors = useColors();
  const styles = createStyles(colors);
  const groups = useGroupStore((s) => s.groups);
  const isLoading = useGroupStore((s) => s.isLoading);
  const fetchGroups = useGroupStore((s) => s.fetchGroups);
  const joinGroupByCode = useGroupStore((s) => s.joinGroupByCode);
  const getGroupBalances = useExpenseStore((s) => s.getGroupBalances);
  const fetchExpenses = useExpenseStore((s) => s.fetchExpenses);
  const userId = useAuthStore((s) => s.user?.id) ?? '';

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchGroups();
  }, []);

  // Fetch expenses for all groups to compute balances
  useEffect(() => {
    groups.forEach((g) => fetchExpenses(g.id));
  }, [groups.length]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchGroups();
    setRefreshing(false);
  };

  const filteredGroups = search
    ? groups.filter((g) => g.name.toLowerCase().includes(search.toLowerCase()))
    : groups;

  const handleGroupPress = (group: Group) => {
    navigation.getParent()?.navigate('GroupDetail', { groupId: group.id });
  };

  const handleCreateGroup = () => {
    navigation.getParent()?.navigate('CreateGroup');
  };

  const handleJoinGroup = () => {
    Alert.prompt(
      'Join Group',
      'Enter the invite code:',
      async (code) => {
        if (!code?.trim()) return;
        try {
          const result = await joinGroupByCode(code.trim());
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          if (result.status === 'already_member') {
            Alert.alert('Already a member', "You're already in this group.");
          } else {
            Alert.alert('Joined!', 'You have joined the group.');
          }
        } catch (error) {
          Alert.alert('Error', 'Invalid invite code. Please check and try again.');
        }
      },
      'plain-text',
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Groups</Text>
        <View style={styles.headerButtons}>
          <Pressable onPress={handleJoinGroup} style={styles.headerIcon}>
            <Ionicons name="enter-outline" size={22} color={colors.text.secondary} />
          </Pressable>
          <Pressable onPress={handleCreateGroup} style={styles.headerIcon}>
            <Ionicons name="add-circle" size={28} color={theme.colors.brand.primary} />
          </Pressable>
        </View>
      </View>

      {/* Search */}
      {groups.length > 0 && (
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={18} color={colors.text.tertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search groups"
            placeholderTextColor={colors.text.tertiary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.text.tertiary} />
            </Pressable>
          )}
        </View>
      )}

      {/* Groups List */}
      <FlatList
        data={filteredGroups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const balances = getGroupBalances(item.id, item.members);
          const myBalance = balances.find((b) => b.userId === userId)?.amount ?? 0;
          return (
            <GroupCard group={item} balance={myBalance} onPress={() => handleGroupPress(item)} />
          );
        }}
        contentContainerStyle={[
          styles.list,
          filteredGroups.length === 0 && styles.emptyList,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.brand.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon={<Text style={{ fontSize: 56 }}>{'👥'}</Text>}
            title="No groups yet"
            subtitle="Create a group or join one with an invite code"
            actionLabel="Create Group"
            onAction={handleCreateGroup}
          />
        }
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingVertical: theme.spacing.lg,
  },
  title: {
    ...theme.text.h1,
    color: colors.text.primary,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  headerIcon: {
    padding: theme.spacing.xs,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: theme.radius.md,
    marginHorizontal: theme.screen.paddingHorizontal,
    marginBottom: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    height: 40,
    gap: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...theme.text.bodySmall,
    color: colors.text.primary,
  },
  list: {
    paddingHorizontal: theme.screen.paddingHorizontal,
    paddingBottom: 100,
  },
  emptyList: {
    flex: 1,
  },
});
