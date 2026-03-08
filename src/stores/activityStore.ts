import { create } from 'zustand';
import { supabase } from '@/config/supabase';
import { DEV_SKIP_AUTH } from '@/config/constants';
import type { ActivityItem } from '@/types/models';

const PAGE_SIZE = 20;

// Dev mock activities
const DEV_MOCK_ACTIVITIES: ActivityItem[] = [
  {
    id: 'dev-act-001',
    type: 'expense_added',
    actorId: 'dev-user-001',
    actorName: 'You',
    groupId: 'dev-group-001',
    groupName: 'Trip to Rome',
    groupEmoji: '🇮🇹',
    metadata: { description: 'Pizza Night', amount: 4500, currency: 'USD', category: 'food' },
    createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: 'dev-act-002',
    type: 'member_joined',
    actorId: 'dev-user-003',
    actorName: 'Sarah Lee',
    groupId: 'dev-group-001',
    groupName: 'Trip to Rome',
    groupEmoji: '🇮🇹',
    metadata: {},
    createdAt: new Date(Date.now() - 5 * 3600000).toISOString(),
  },
  {
    id: 'dev-act-003',
    type: 'expense_added',
    actorId: 'dev-user-002',
    actorName: 'Alex Kim',
    groupId: 'dev-group-001',
    groupName: 'Trip to Rome',
    groupEmoji: '🇮🇹',
    metadata: { description: 'Uber to Airport', amount: 3400, currency: 'USD', category: 'transport' },
    createdAt: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
  {
    id: 'dev-act-004',
    type: 'settlement',
    actorId: 'dev-user-004',
    actorName: 'Jamie Chen',
    groupId: 'dev-group-002',
    groupName: 'Apartment 4B',
    groupEmoji: '🏠',
    metadata: { to_user_id: 'dev-user-001', to_name: 'You', amount: 4375, currency: 'USD', method: 'venmo' },
    createdAt: new Date(Date.now() - 48 * 3600000).toISOString(),
  },
  {
    id: 'dev-act-005',
    type: 'expense_added',
    actorId: 'dev-user-001',
    actorName: 'You',
    groupId: 'dev-group-002',
    groupName: 'Apartment 4B',
    groupEmoji: '🏠',
    metadata: { description: 'Groceries', amount: 8750, currency: 'USD', category: 'groceries' },
    createdAt: new Date(Date.now() - 72 * 3600000).toISOString(),
  },
  {
    id: 'dev-act-006',
    type: 'expense_added',
    actorId: 'dev-user-003',
    actorName: 'Sarah Lee',
    groupId: 'dev-group-001',
    groupName: 'Trip to Rome',
    groupEmoji: '🇮🇹',
    metadata: { description: 'Hotel (2 nights)', amount: 24000, currency: 'USD', category: 'accommodation' },
    createdAt: new Date(Date.now() - 96 * 3600000).toISOString(),
  },
  {
    id: 'dev-act-007',
    type: 'comment_added',
    actorId: 'dev-user-002',
    actorName: 'Alex Kim',
    groupId: 'dev-group-001',
    groupName: 'Trip to Rome',
    groupEmoji: '🇮🇹',
    expenseId: 'dev-exp-003',
    metadata: { description: 'Hotel (2 nights)', comment_preview: 'Can we split this differently?' },
    createdAt: new Date(Date.now() - 120 * 3600000).toISOString(),
  },
];

interface ActivityState {
  activities: ActivityItem[];
  isLoading: boolean;
  hasMore: boolean;
  filterGroupId: string | null;

  fetchActivities: (groupId?: string | null, reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  setFilterGroup: (groupId: string | null) => void;
}

export const useActivityStore = create<ActivityState>()((set, get) => ({
  activities: [],
  isLoading: false,
  hasMore: true,
  filterGroupId: null,

  fetchActivities: async (groupId?: string | null, reset = true) => {
    const filterGroup = groupId !== undefined ? groupId : get().filterGroupId;

    if (DEV_SKIP_AUTH) {
      const filtered = filterGroup
        ? DEV_MOCK_ACTIVITIES.filter((a) => a.groupId === filterGroup)
        : DEV_MOCK_ACTIVITIES;
      set({
        activities: filtered,
        isLoading: false,
        hasMore: false,
        filterGroupId: filterGroup ?? null,
      });
      return;
    }

    set({ isLoading: true });
    try {
      let query = supabase
        .from('activities')
        .select(`
          id, type, actor_id, expense_id, metadata, created_at,
          group:groups(id, name, emoji),
          actor:profiles!actor_id(display_name, avatar_url)
        `)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);

      if (filterGroup) {
        query = query.eq('group_id', filterGroup);
      }

      const { data, error } = await query;
      if (error) throw error;

      const mapped: ActivityItem[] = (data ?? []).map((row: any) => ({
        id: row.id,
        type: row.type,
        actorId: row.actor_id,
        actorName: row.actor?.display_name ?? 'Unknown',
        actorAvatarUrl: row.actor?.avatar_url ?? undefined,
        groupId: row.group?.id ?? '',
        groupName: row.group?.name ?? '',
        groupEmoji: row.group?.emoji ?? '👥',
        expenseId: row.expense_id ?? undefined,
        metadata: row.metadata ?? {},
        createdAt: row.created_at,
      }));

      set({
        activities: reset ? mapped : [...get().activities, ...mapped],
        isLoading: false,
        hasMore: mapped.length >= PAGE_SIZE,
        filterGroupId: filterGroup ?? null,
      });
    } catch (error) {
      console.error('Error fetching activities:', error);
      set({ isLoading: false });
    }
  },

  loadMore: async () => {
    const { activities, hasMore, isLoading, filterGroupId } = get();
    if (!hasMore || isLoading) return;

    const lastItem = activities[activities.length - 1];
    if (!lastItem) return;

    if (DEV_SKIP_AUTH) {
      // Dev mode has no pagination
      set({ hasMore: false });
      return;
    }

    set({ isLoading: true });
    try {
      let query = supabase
        .from('activities')
        .select(`
          id, type, actor_id, expense_id, metadata, created_at,
          group:groups(id, name, emoji),
          actor:profiles!actor_id(display_name, avatar_url)
        `)
        .order('created_at', { ascending: false })
        .lt('created_at', lastItem.createdAt)
        .limit(PAGE_SIZE);

      if (filterGroupId) {
        query = query.eq('group_id', filterGroupId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const mapped: ActivityItem[] = (data ?? []).map((row: any) => ({
        id: row.id,
        type: row.type,
        actorId: row.actor_id,
        actorName: row.actor?.display_name ?? 'Unknown',
        actorAvatarUrl: row.actor?.avatar_url ?? undefined,
        groupId: row.group?.id ?? '',
        groupName: row.group?.name ?? '',
        groupEmoji: row.group?.emoji ?? '👥',
        expenseId: row.expense_id ?? undefined,
        metadata: row.metadata ?? {},
        createdAt: row.created_at,
      }));

      set({
        activities: [...get().activities, ...mapped],
        isLoading: false,
        hasMore: mapped.length >= PAGE_SIZE,
      });
    } catch (error) {
      console.error('Error loading more activities:', error);
      set({ isLoading: false });
    }
  },

  setFilterGroup: (groupId: string | null) => {
    set({ filterGroupId: groupId });
    get().fetchActivities(groupId, true);
  },
}));
