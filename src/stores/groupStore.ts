import { create } from 'zustand';
import { supabase } from '@/config/supabase';
import { DEV_SKIP_AUTH } from '@/config/constants';
import { SHARE_CODE_LENGTH } from '@/config/constants';
import type { Group, GroupMember, CurrencyCode } from '@/types/models';
import * as Crypto from 'expo-crypto';

function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I/O/0/1 to avoid confusion
  let code = '';
  for (let i = 0; i < SHARE_CODE_LENGTH; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Dev mock data
const DEV_MOCK_GROUPS: Group[] = [
  {
    id: 'dev-group-001',
    name: 'Weekend Trip',
    emoji: '✈️',
    currency: 'USD',
    members: [
      { userId: 'dev-user-001', displayName: 'Dev User', role: 'admin', joinedAt: new Date().toISOString() },
      { userId: 'dev-user-002', displayName: 'Alex Chen', role: 'member', joinedAt: new Date().toISOString() },
      { userId: 'dev-user-003', displayName: 'Sara Johnson', role: 'member', joinedAt: new Date().toISOString() },
    ],
    simplifyDebts: true,
    shareCode: 'ABCD1234',
    createdBy: 'dev-user-001',
    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'dev-group-002',
    name: 'Roommates',
    emoji: '🏠',
    currency: 'USD',
    members: [
      { userId: 'dev-user-001', displayName: 'Dev User', role: 'admin', joinedAt: new Date().toISOString() },
      { userId: 'dev-user-004', displayName: 'Mike Wilson', role: 'member', joinedAt: new Date().toISOString() },
    ],
    simplifyDebts: true,
    shareCode: 'EFGH5678',
    createdBy: 'dev-user-001',
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

interface GroupState {
  groups: Group[];
  currentGroup: Group | null;
  isLoading: boolean;
  error: string | null;

  fetchGroups: () => Promise<void>;
  fetchGroupById: (groupId: string) => Promise<void>;
  createGroup: (name: string, emoji: string, currency: CurrencyCode) => Promise<Group>;
  joinGroupByCode: (code: string) => Promise<{ groupId: string; status: string }>;
  setCurrentGroup: (group: Group | null) => void;
}

export const useGroupStore = create<GroupState>()((set, get) => ({
  groups: [],
  currentGroup: null,
  isLoading: false,
  error: null,

  fetchGroups: async () => {
    if (DEV_SKIP_AUTH) {
      set({ groups: DEV_MOCK_GROUPS, isLoading: false });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      // Fetch groups where user is a member
      const { data: memberRows, error: memberError } = await supabase
        .from('group_members')
        .select('group_id');

      if (memberError) throw memberError;

      const groupIds = memberRows?.map((r) => r.group_id) ?? [];
      if (groupIds.length === 0) {
        set({ groups: [], isLoading: false });
        return;
      }

      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select('*')
        .in('id', groupIds)
        .order('updated_at', { ascending: false });

      if (groupsError) throw groupsError;

      // Fetch members for all groups
      const { data: allMembers, error: membersError } = await supabase
        .from('group_members')
        .select('group_id, user_id, role, joined_at')
        .in('group_id', groupIds);

      if (membersError) throw membersError;

      // Fetch profiles for all member user IDs
      const memberUserIds = [...new Set(allMembers?.map((m) => m.user_id) ?? [])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url')
        .in('id', memberUserIds);

      const profileMap = new Map(profiles?.map((p) => [p.id, p]) ?? []);

      const groups: Group[] = (groupsData ?? []).map((g) => ({
        id: g.id,
        name: g.name,
        emoji: g.emoji ?? '👥',
        currency: g.currency ?? 'USD',
        simplifyDebts: g.simplify_debts ?? true,
        shareCode: g.share_code,
        createdBy: g.created_by,
        createdAt: g.created_at,
        updatedAt: g.updated_at,
        members: (allMembers ?? [])
          .filter((m) => m.group_id === g.id)
          .map((m) => {
            const profile = profileMap.get(m.user_id);
            return {
              userId: m.user_id,
              displayName: profile?.display_name ?? 'Unknown',
              avatarUrl: profile?.avatar_url ?? undefined,
              role: m.role as 'admin' | 'member',
              joinedAt: m.joined_at,
            };
          }),
      }));

      set({ groups, isLoading: false });
    } catch (error) {
      console.error('Error fetching groups:', error);
      set({ error: 'Failed to fetch groups', isLoading: false });
    }
  },

  fetchGroupById: async (groupId: string) => {
    if (DEV_SKIP_AUTH) {
      const group = get().groups.find((g) => g.id === groupId) ?? null;
      set({ currentGroup: group });
      return;
    }

    try {
      const { data: g, error: groupError } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .single();

      if (groupError) throw groupError;

      const { data: members, error: membersError } = await supabase
        .from('group_members')
        .select('user_id, role, joined_at')
        .eq('group_id', groupId);

      if (membersError) throw membersError;

      const memberUserIds = members?.map((m) => m.user_id) ?? [];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url')
        .in('id', memberUserIds);

      const profileMap = new Map(profiles?.map((p) => [p.id, p]) ?? []);

      const group: Group = {
        id: g.id,
        name: g.name,
        emoji: g.emoji ?? '👥',
        currency: g.currency ?? 'USD',
        simplifyDebts: g.simplify_debts ?? true,
        shareCode: g.share_code,
        createdBy: g.created_by,
        createdAt: g.created_at,
        updatedAt: g.updated_at,
        members: (members ?? []).map((m) => {
          const profile = profileMap.get(m.user_id);
          return {
            userId: m.user_id,
            displayName: profile?.display_name ?? 'Unknown',
            avatarUrl: profile?.avatar_url ?? undefined,
            role: m.role as 'admin' | 'member',
            joinedAt: m.joined_at,
          };
        }),
      };

      set({ currentGroup: group });
    } catch (error) {
      console.error('Error fetching group:', error);
    }
  },

  createGroup: async (name: string, emoji: string, currency: CurrencyCode) => {
    const shareCode = generateShareCode();

    if (DEV_SKIP_AUTH) {
      const newGroup: Group = {
        id: Crypto.randomUUID(),
        name,
        emoji,
        currency,
        members: [
          { userId: 'dev-user-001', displayName: 'Dev User', role: 'admin', joinedAt: new Date().toISOString() },
        ],
        simplifyDebts: true,
        shareCode,
        createdBy: 'dev-user-001',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      set({ groups: [newGroup, ...get().groups] });
      return newGroup;
    }

    const { data, error } = await supabase
      .from('groups')
      .insert({
        name,
        emoji,
        currency,
        share_code: shareCode,
        created_by: (await supabase.auth.getUser()).data.user?.id,
      })
      .select()
      .single();

    if (error) throw error;

    // Add creator as admin member
    const userId = (await supabase.auth.getUser()).data.user?.id;
    await supabase.from('group_members').insert({
      group_id: data.id,
      user_id: userId,
      role: 'admin',
    });

    const newGroup: Group = {
      id: data.id,
      name: data.name,
      emoji: data.emoji,
      currency: data.currency,
      members: [],
      simplifyDebts: data.simplify_debts,
      shareCode: data.share_code,
      createdBy: data.created_by,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    // Refresh groups to include members
    await get().fetchGroups();
    return newGroup;
  },

  joinGroupByCode: async (code: string) => {
    if (DEV_SKIP_AUTH) {
      return { groupId: 'dev-group-mock', status: 'joined' };
    }

    const { data, error } = await supabase.rpc('join_group_by_code', { code });
    if (error) throw error;

    await get().fetchGroups();
    return { groupId: data.group_id, status: data.status };
  },

  setCurrentGroup: (group) => set({ currentGroup: group }),
}));
