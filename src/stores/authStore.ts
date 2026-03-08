import { create } from 'zustand';
import { supabase } from '@/config/supabase';
import { DEV_SKIP_AUTH } from '@/config/constants';
import type { Session } from '@supabase/supabase-js';
import type { User } from '@/types/models';

const DEV_MOCK_USER: User = {
  id: 'dev-user-001',
  email: 'dev@fairshare.app',
  displayName: 'Dev User',
  defaultCurrency: 'USD',
  isPro: true,
  isEarlyAdopter: true,
  createdAt: new Date().toISOString(),
};

interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  initialize: () => Promise<void>;
  fetchProfile: (userId: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Pick<User, 'displayName' | 'avatarUrl' | 'defaultCurrency'>>) => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  session: null,
  isLoading: true,
  isAuthenticated: false,

  initialize: async () => {
    if (DEV_SKIP_AUTH) {
      set({ user: DEV_MOCK_USER, isAuthenticated: true, isLoading: false });
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        set({ session, isAuthenticated: true });
        await get().fetchProfile(session.user.id);
      }

      // Listen for auth state changes
      supabase.auth.onAuthStateChange(async (event, newSession) => {
        set({
          session: newSession,
          isAuthenticated: !!newSession,
        });

        if (event === 'SIGNED_IN' && newSession) {
          await get().fetchProfile(newSession.user.id);
        } else if (event === 'SIGNED_OUT') {
          set({ user: null });
        }
      });
    } catch (error) {
      console.error('Auth initialization error:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  fetchProfile: async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return;
    }

    if (data) {
      const session = get().session;
      set({
        user: {
          id: data.id,
          email: session?.user?.email ?? '',
          displayName: data.display_name,
          avatarUrl: data.avatar_url ?? undefined,
          defaultCurrency: data.default_currency ?? 'USD',
          isPro: data.is_pro ?? false,
          proExpiresAt: data.pro_expires_at ?? undefined,
          isEarlyAdopter: data.is_early_adopter ?? false,
          createdAt: data.created_at,
        },
      });
    }
  },

  signInWithEmail: async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  },

  signUpWithEmail: async (email: string, password: string, displayName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: displayName },
      },
    });
    if (error) throw error;
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    set({ user: null, session: null, isAuthenticated: false });
  },

  updateProfile: async (updates) => {
    const userId = get().user?.id;
    if (!userId) return;

    const dbUpdates: Record<string, unknown> = {};
    if (updates.displayName !== undefined) dbUpdates.display_name = updates.displayName;
    if (updates.avatarUrl !== undefined) dbUpdates.avatar_url = updates.avatarUrl;
    if (updates.defaultCurrency !== undefined) dbUpdates.default_currency = updates.defaultCurrency;
    dbUpdates.updated_at = new Date().toISOString();

    const { error } = await supabase
      .from('profiles')
      .update(dbUpdates)
      .eq('id', userId);

    if (error) throw error;

    set({
      user: get().user ? { ...get().user!, ...updates } : null,
    });
  },
}));
