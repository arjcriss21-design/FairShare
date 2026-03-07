# ============================================================
# FAIRSHARE — CLAUDE CODE BUILD PROMPT (FINAL v4)
# ============================================================
# The Anti-Splitwise. Free. Beautiful. No BS.
#
# STRATEGY CONTEXT FOR CLAUDE CODE:
# - This is a LEAN MVP. Ship in 6 weeks half-time (~120 dev hours).
# - Build starts April 1, 2026. Target App Store submission: mid-May 2026.
# - Target: iOS + Android via Expo/React Native
# - Backend: Supabase (shared infra pattern with developer's other app MeetAI)
# - The #1 priority is the VIRAL LOOP, not feature count.
# - The #2 priority is UI BEAUTY — this is the competitive advantage.
# - Say NO to scope creep. If a feature isn't listed below, don't build it.
#
# ARCHITECTURE NOTES (from 3 rounds of CTO-level review + v4 refinements):
# - All money stored as INTEGER CENTS. Never floats.
# - Expenses + splits created via atomic RPC (not separate inserts).
# - Group join via SECURITY DEFINER RPC (bypasses RLS safely).
# - CSV import processed server-side via Edge Function (not on device).
# - Invite links served via Edge Function with CDN caching + OG tags.
# - In-app purchases via RevenueCat SDK (not raw StoreKit/BillingClient).
# - Apple requires "Delete Account" — included in Profile screen.
# - 3 FREE split methods: equal, exact, AND percentage (not paywalled).
# - Only 500 founding member Pro spots (real scarcity, not inflated).
# ============================================================

# PROJECT SETUP
# ============================================================

Create a new Expo project with TypeScript:

```bash
npx create-expo-app FairShare --template expo-template-blank-typescript
cd FairShare
```

Install dependencies (ONLY what the MVP needs — nothing more):

```bash
# Navigation
npx expo install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/native-stack react-native-screens react-native-safe-area-context

# UI & Animation
npx expo install react-native-reanimated react-native-gesture-handler expo-blur expo-haptics expo-linear-gradient react-native-svg

# State & Storage
npx expo install zustand @react-native-async-storage/async-storage

# Backend & Auth
npx expo install @supabase/supabase-js expo-secure-store expo-auth-session expo-crypto expo-web-browser

# In-App Purchases (via RevenueCat — handles Apple/Google billing)
npx expo install react-native-purchases

# Notifications & Sharing
npx expo install expo-notifications expo-sharing expo-clipboard expo-linking

# File handling (for CSV upload)
npx expo install expo-document-picker expo-file-system

# Utilities
npx expo install expo-font @expo-google-fonts/dm-sans @expo-google-fonts/space-grotesk expo-splash-screen date-fns uuid
```

**CRITICAL — In-App Purchase Notes:**
- ALL paywall logic goes through RevenueCat SDK (`react-native-purchases`).
- Do NOT write raw StoreKit (iOS) or BillingClient (Android) code.
- RevenueCat handles receipt validation, subscription status, cross-platform
  entitlements, restore purchases, and the Trip Pass (non-renewing) logic.
- Free tier covers up to $2,500/month in tracked revenue.
- Configure products in RevenueCat dashboard, not just App Store Connect.

NOTE: We use Zustand (not Redux) — lighter, simpler, faster to build with for a solo dev.
NOTE: We use DM Sans + Space Grotesk (not Inter/Roboto) — distinctive, modern, not generic AI-slop fonts.

# ============================================================
# FOLDER STRUCTURE — LEAN MVP ONLY
# ============================================================

```
FairShare/
├── App.tsx
├── app.json
├── src/
│   ├── config/
│   │   ├── supabase.ts           # Supabase client (SHARED pattern with MeetAI)
│   │   ├── revenueCat.ts         # RevenueCat setup + product IDs
│   │   ├── theme.ts              # Design system
│   │   └── constants.ts          # App constants + feature flags
│   │
│   ├── stores/                    # Zustand stores
│   │   ├── authStore.ts
│   │   ├── groupStore.ts
│   │   ├── expenseStore.ts
│   │   ├── purchaseStore.ts      # RevenueCat entitlements + subscription state
│   │   └── settingsStore.ts
│   │
│   ├── navigation/
│   │   ├── RootNavigator.tsx      # Auth vs Main
│   │   ├── MainTabs.tsx           # Bottom tabs
│   │   └── types.ts
│   │
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── WelcomeScreen.tsx  # Onboarding (3 slides max)
│   │   │   └── AuthScreen.tsx     # Login + Signup combined
│   │   │
│   │   ├── home/
│   │   │   └── HomeScreen.tsx     # Dashboard
│   │   │
│   │   ├── groups/
│   │   │   ├── GroupsScreen.tsx   # Groups list
│   │   │   ├── GroupDetailScreen.tsx
│   │   │   └── CreateGroupScreen.tsx
│   │   │
│   │   ├── expenses/
│   │   │   ├── AddExpenseScreen.tsx
│   │   │   └── ExpenseDetailScreen.tsx
│   │   │
│   │   ├── settle/
│   │   │   └── SettleUpScreen.tsx
│   │   │
│   │   └── profile/
│   │       ├── ProfileScreen.tsx
│   │       └── DeleteAccountScreen.tsx  # Apple requirement (5.1.1)
│   │
│   ├── components/                # Reusable shared components
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── AmountDisplay.tsx  # Animated money display
│   │   │   ├── BottomSheet.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   └── LoadingSkeleton.tsx
│   │   │
│   │   ├── groups/
│   │   │   ├── GroupCard.tsx
│   │   │   ├── MemberRow.tsx
│   │   │   └── BalanceSummary.tsx
│   │   │
│   │   ├── expenses/
│   │   │   ├── ExpenseRow.tsx
│   │   │   ├── SplitSelector.tsx  # MUST show real-time sum validation
│   │   │   └── CategoryIcon.tsx
│   │   │
│   │   └── settle/
│   │       ├── SettlementCard.tsx
│   │       └── ConfettiOverlay.tsx
│   │
│   ├── utils/
│   │   ├── splitCalculator.ts     # Core split math (integer arithmetic)
│   │   ├── debtSimplifier.ts      # Minimize transactions algorithm
│   │   ├── currency.ts            # Format amounts
│   │   └── sharing.ts             # Generate share links + messages
│   │
│   ├── services/
│   │   ├── notifications.ts
│   │   └── splitwiseImport.ts     # CSV UPLOAD ONLY (parsing is server-side)
│   │
│   └── types/
│       └── models.ts
│
├── supabase/
│   ├── schema.sql                 # Tables + RLS + RPCs
│   └── functions/
│       ├── invite-page/           # Edge Function: serves /join/:code HTML
│       │   └── index.ts
│       └── import-csv/            # Edge Function: parses Splitwise CSV
│           └── index.ts
```

Total: ~40 files. Still lean.

# ============================================================
# DESIGN SYSTEM — THE "MILLION DOLLAR LOOK"
# ============================================================

Create `src/config/theme.ts`:

The design direction is: **"Refined dark luxury meets playful accessibility"**
Think: if Revolut and Duolingo had a baby that handled money.

- Dark mode default (OLED true black) — feels premium
- Light mode available — clean, airy
- Bold accent colors — NOT generic purple gradients
- Generous whitespace — breathe
- Micro-animations on every interaction — alive
- Rounded, soft shapes — approachable, not corporate

```typescript
import { Dimensions } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const theme = {
  // ─── COLORS ───────────────────────────────────────────────
  colors: {
    // Brand — Warm coral to electric mint gradient (distinctive, not generic)
    brand: {
      primary: '#FF6B4A',       // Warm coral — energy, action
      secondary: '#00E5A0',     // Electric mint — money, positive
      gradient: ['#FF6B4A', '#FF8F6B'],  // Warm gradient
      gradientAlt: ['#00E5A0', '#00C9DB'], // Cool gradient
    },

    // Semantic — Money colors
    money: {
      positive: '#00E5A0',      // You are owed (mint green)
      negative: '#FF4757',      // You owe (warm red)
      neutral: '#8B95A5',       // Settled / zero
    },

    // Dark theme (DEFAULT)
    dark: {
      bg: '#000000',             // True OLED black
      surface: '#111318',        // Card background
      surfaceElevated: '#1A1D24', // Elevated cards, modals
      surfaceHover: '#22262F',   // Pressed states
      border: '#2A2E37',
      borderLight: '#1E2128',
      text: {
        primary: '#FFFFFF',
        secondary: '#8B95A5',
        tertiary: '#555D6B',
      },
    },

    // Light theme
    light: {
      bg: '#F5F6F8',
      surface: '#FFFFFF',
      surfaceElevated: '#FFFFFF',
      surfaceHover: '#F0F1F3',
      border: '#E5E7EB',
      borderLight: '#F0F1F3',
      text: {
        primary: '#111318',
        secondary: '#6B7280',
        tertiary: '#9CA3AF',
      },
    },

    // System
    white: '#FFFFFF',
    black: '#000000',
    error: '#FF4757',
    warning: '#FFBE0B',
    info: '#3B82F6',
  },

  // ─── TYPOGRAPHY ─────────────────────────────────────────────
  // DM Sans for body (friendly, readable)
  // Space Grotesk for numbers + headings (distinctive, techy-but-warm)
  fonts: {
    heading: 'SpaceGrotesk_700Bold',
    headingMedium: 'SpaceGrotesk_500Medium',
    body: 'DMSans_400Regular',
    bodyMedium: 'DMSans_500Medium',
    bodySemiBold: 'DMSans_600SemiBold',
    bodyBold: 'DMSans_700Bold',
    mono: 'SpaceGrotesk_400Regular', // For amounts
  },

  text: {
    // Large display (total balance on home)
    displayLarge: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 48, lineHeight: 56 },
    displayMedium: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 36, lineHeight: 44 },

    // Headings
    h1: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 28, lineHeight: 36 },
    h2: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 22, lineHeight: 30 },
    h3: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 18, lineHeight: 26 },

    // Body
    body: { fontFamily: 'DMSans_400Regular', fontSize: 16, lineHeight: 24 },
    bodyMedium: { fontFamily: 'DMSans_500Medium', fontSize: 16, lineHeight: 24 },
    bodySemiBold: { fontFamily: 'DMSans_600SemiBold', fontSize: 16, lineHeight: 24 },
    bodySmall: { fontFamily: 'DMSans_400Regular', fontSize: 14, lineHeight: 20 },

    // Amounts (always use Space Grotesk for numbers)
    amount: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 24, lineHeight: 32 },
    amountSmall: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 16, lineHeight: 22 },

    // Labels
    label: { fontFamily: 'DMSans_500Medium', fontSize: 12, lineHeight: 16, letterSpacing: 0.5 },
    caption: { fontFamily: 'DMSans_400Regular', fontSize: 12, lineHeight: 16 },
  },

  // ─── SPACING ────────────────────────────────────────────────
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    xxxl: 48,
  },

  // ─── RADIUS ─────────────────────────────────────────────────
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 28,
    full: 9999,
  },

  // ─── SHADOWS (light mode only) ─────────────────────────────
  shadows: {
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 3,
    },
    elevated: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.1,
      shadowRadius: 24,
      elevation: 6,
    },
  },

  // ─── LAYOUT ─────────────────────────────────────────────────
  screen: {
    paddingHorizontal: 20,
    maxWidth: Math.min(SCREEN_WIDTH, 428), // iPhone 14 Pro Max
  },
};

// ─── CATEGORY EMOJI MAP ─────────────────────────────────────
export const CATEGORIES = {
  food: { emoji: '🍕', label: 'Food' },
  drinks: { emoji: '🍺', label: 'Drinks' },
  groceries: { emoji: '🛒', label: 'Groceries' },
  transport: { emoji: '🚕', label: 'Transport' },
  accommodation: { emoji: '🏠', label: 'Accommodation' },
  entertainment: { emoji: '🎬', label: 'Entertainment' },
  shopping: { emoji: '🛍️', label: 'Shopping' },
  utilities: { emoji: '💡', label: 'Utilities' },
  rent: { emoji: '🏡', label: 'Rent' },
  travel: { emoji: '✈️', label: 'Travel' },
  health: { emoji: '💊', label: 'Health' },
  gifts: { emoji: '🎁', label: 'Gifts' },
  subscriptions: { emoji: '📱', label: 'Subscriptions' },
  other: { emoji: '📦', label: 'Other' },
} as const;
```

# ============================================================
# DATA MODELS
# ============================================================

Create `src/types/models.ts`:

```typescript
// ─── CORE TYPES ─────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  defaultCurrency: CurrencyCode;
  isPro: boolean;
  proExpiresAt?: string;         // null = free, date = pro expiry, "lifetime" = forever
  isEarlyAdopter: boolean;       // First 500 users = "Founding Member — Free Forever Pro"
  createdAt: string;
}

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'AUD' | 'CAD' | 'JPY' | 'SGD';

export interface Group {
  id: string;
  name: string;
  emoji: string;
  currency: CurrencyCode;
  members: GroupMember[];
  simplifyDebts: boolean;
  shareCode: string;              // 8-char unique code for invite links
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface GroupMember {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  role: 'admin' | 'member';
  joinedAt: string;
}

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amount: number;                 // ALWAYS stored in cents (integer)
  currency: CurrencyCode;
  category: keyof typeof import('../config/theme').CATEGORIES;
  paidBy: string;                 // userId (MVP: single payer only)
  splitMethod: 'equal' | 'exact' | 'percentage';  // MVP: all three are FREE
  splits: ExpenseSplit[];
  notes?: string;
  date: string;                   // ISO date
  createdBy: string;
  createdAt: string;
}

export interface ExpenseSplit {
  userId: string;
  amount: number;                 // In cents
  isPaid: boolean;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: number;                 // In cents
  currency: CurrencyCode;
  method: 'cash' | 'upi' | 'paypal' | 'venmo' | 'applepay' | 'other';
  createdAt: string;
}

// ─── COMPUTED TYPES ─────────────────────────────────────────

export interface Balance {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  amount: number;                 // Positive = owed TO you, Negative = you OWE
}

export interface SimplifiedDebt {
  from: { userId: string; displayName: string; avatarUrl?: string };
  to: { userId: string; displayName: string; avatarUrl?: string };
  amount: number;
}

// ─── ACTIVITY (for home feed) ──────────────────────────────

export interface ActivityItem {
  id: string;
  type: 'expense_added' | 'expense_deleted' | 'settlement' | 'member_joined';
  actorName: string;
  groupId: string;
  groupName: string;
  groupEmoji: string;
  description: string;
  amount?: number;
  currency?: CurrencyCode;
  timestamp: string;
}

// ─── IMPORT JOB (for Splitwise CSV tracking) ───────────────

export interface ImportJob {
  id: string;
  userId: string;
  status: 'uploading' | 'processing' | 'completed' | 'failed';
  totalRows?: number;
  processedRows?: number;
  errorMessage?: string;
  createdAt: string;
}
```

# ============================================================
# SUPABASE SCHEMA — MVP (BATTLE-TESTED v4)
# ============================================================
#
# This schema has been stress-tested across 3 rounds of review.
# Key architectural decisions:
# 1. Expenses + splits created via atomic RPC (not separate inserts)
# 2. Group joining via SECURITY DEFINER RPC (bypasses RLS chicken-and-egg)
# 3. Account deletion via RPC (Apple App Store requirement 5.1.1)
# 4. All member validation happens server-side in RPCs
# ============================================================

Create `supabase/schema.sql`:

```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── PROFILES ──────────────────────────────────────────────
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  default_currency TEXT DEFAULT 'USD',
  is_pro BOOLEAN DEFAULT false,
  pro_expires_at TIMESTAMPTZ,
  is_early_adopter BOOLEAN DEFAULT false,
  push_token TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── GROUPS ────────────────────────────────────────────────
CREATE TABLE public.groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  emoji TEXT DEFAULT '👥',
  currency TEXT DEFAULT 'USD',
  simplify_debts BOOLEAN DEFAULT true,
  share_code TEXT UNIQUE NOT NULL,  -- 8-char invite code
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── GROUP MEMBERS ─────────────────────────────────────────
CREATE TABLE public.group_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (group_id, user_id)
);

-- ─── EXPENSES ──────────────────────────────────────────────
-- NOTE: Do NOT insert into this table directly from the client.
-- Use the create_expense_with_splits() RPC instead.
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount INTEGER NOT NULL,           -- CENTS (never float for money)
  currency TEXT DEFAULT 'USD',
  category TEXT NOT NULL DEFAULT 'other',
  paid_by UUID REFERENCES public.profiles(id),
  split_method TEXT DEFAULT 'equal' CHECK (split_method IN ('equal', 'exact', 'percentage')),
  notes TEXT,
  date DATE DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES public.profiles(id),
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EXPENSE SPLITS ────────────────────────────────────────
-- NOTE: Do NOT insert into this table directly from the client.
-- Use the create_expense_with_splits() RPC instead.
CREATE TABLE public.expense_splits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  expense_id UUID REFERENCES public.expenses(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id),
  amount INTEGER NOT NULL,            -- CENTS
  is_paid BOOLEAN DEFAULT false
);

-- ─── SETTLEMENTS ───────────────────────────────────────────
CREATE TABLE public.settlements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
  from_user_id UUID REFERENCES public.profiles(id),
  to_user_id UUID REFERENCES public.profiles(id),
  amount INTEGER NOT NULL,            -- CENTS
  currency TEXT DEFAULT 'USD',
  method TEXT DEFAULT 'cash',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EARLY ADOPTER COUNTER ─────────────────────────────────
CREATE TABLE public.app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
INSERT INTO public.app_config (key, value) VALUES ('early_adopter_count', '0');
INSERT INTO public.app_config (key, value) VALUES ('early_adopter_limit', '500');

-- ─── IMPORT JOBS (tracks CSV import progress) ──────────────
CREATE TABLE public.import_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,            -- Path in Supabase Storage
  status TEXT DEFAULT 'uploading' CHECK (status IN ('uploading', 'processing', 'completed', 'failed')),
  total_rows INTEGER,
  processed_rows INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ROW LEVEL SECURITY ────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;

-- Profiles: users see own + group members
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can view group member profiles"
  ON public.profiles FOR SELECT USING (
    id IN (
      SELECT gm2.user_id FROM public.group_members gm1
      JOIN public.group_members gm2 ON gm1.group_id = gm2.group_id
      WHERE gm1.user_id = auth.uid()
    )
  );

-- Groups: members only
CREATE POLICY "Members can view groups"
  ON public.groups FOR SELECT USING (
    id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );
CREATE POLICY "Auth users can create groups"
  ON public.groups FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Group members: visible to other members
CREATE POLICY "Members can view group members"
  ON public.group_members FOR SELECT USING (
    group_id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );
-- NOTE: group_members INSERT is handled by join_group_by_code() RPC
-- Direct insert blocked to prevent unauthorized joins
CREATE POLICY "No direct group member inserts"
  ON public.group_members FOR INSERT WITH CHECK (false);

-- Expenses: group members (read-only via RLS; writes go through RPC)
CREATE POLICY "Members can view expenses"
  ON public.expenses FOR SELECT USING (
    group_id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );
-- NOTE: expense INSERT is handled by create_expense_with_splits() RPC
CREATE POLICY "Creator can soft-delete expenses"
  ON public.expenses FOR UPDATE USING (created_by = auth.uid());

-- Splits: group members (read-only; writes go through RPC)
CREATE POLICY "Members can view splits"
  ON public.expense_splits FOR SELECT USING (
    expense_id IN (
      SELECT id FROM public.expenses WHERE group_id IN (
        SELECT group_id FROM public.group_members WHERE user_id = auth.uid()
      )
    )
  );

-- Settlements
CREATE POLICY "Members can view settlements"
  ON public.settlements FOR SELECT USING (
    group_id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );
CREATE POLICY "Members can create settlements"
  ON public.settlements FOR INSERT WITH CHECK (
    from_user_id = auth.uid() OR to_user_id = auth.uid()
  );

-- Import jobs: own only
CREATE POLICY "Users can view own import jobs"
  ON public.import_jobs FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create import jobs"
  ON public.import_jobs FOR INSERT WITH CHECK (user_id = auth.uid());

-- ─── INDEXES ───────────────────────────────────────────────
CREATE INDEX idx_expenses_group ON public.expenses(group_id, date DESC);
CREATE INDEX idx_group_members_user ON public.group_members(user_id);
CREATE INDEX idx_group_members_group ON public.group_members(group_id);
CREATE INDEX idx_splits_expense ON public.expense_splits(expense_id);
CREATE INDEX idx_splits_user ON public.expense_splits(user_id);
CREATE INDEX idx_settlements_group ON public.settlements(group_id);
CREATE INDEX idx_groups_share_code ON public.groups(share_code);
CREATE INDEX idx_import_jobs_user ON public.import_jobs(user_id);


-- ═══════════════════════════════════════════════════════════
-- RPC FUNCTIONS (the "brains" of the backend)
-- ═══════════════════════════════════════════════════════════


-- ─── 1. AUTO-CREATE PROFILE ON SIGNUP ──────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  current_count INTEGER;
  max_count INTEGER;
BEGIN
  SELECT value::INTEGER INTO current_count FROM public.app_config WHERE key = 'early_adopter_count';
  SELECT value::INTEGER INTO max_count FROM public.app_config WHERE key = 'early_adopter_limit';

  INSERT INTO public.profiles (id, display_name, avatar_url, is_early_adopter, is_pro, pro_expires_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url',
    current_count < max_count,
    current_count < max_count,
    CASE WHEN current_count < max_count THEN 'infinity'::TIMESTAMPTZ ELSE NULL END
  );

  IF current_count < max_count THEN
    UPDATE public.app_config SET value = (current_count + 1)::TEXT WHERE key = 'early_adopter_count';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ─── 2. JOIN GROUP BY INVITE CODE ──────────────────────────
-- Bypasses RLS to look up group by share_code (new users can't
-- see the groups table yet because they're not members).
-- This is the CRITICAL function that powers the viral loop.
CREATE OR REPLACE FUNCTION public.join_group_by_code(code TEXT)
RETURNS JSON AS $$
DECLARE
  target_group RECORD;
  existing RECORD;
BEGIN
  -- Find group (bypasses RLS via SECURITY DEFINER)
  SELECT id, name, emoji, currency INTO target_group
  FROM public.groups WHERE share_code = code;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  -- Check if already a member
  SELECT id INTO existing FROM public.group_members
  WHERE group_id = target_group.id AND user_id = auth.uid();

  IF FOUND THEN
    RETURN json_build_object(
      'group_id', target_group.id,
      'group_name', target_group.name,
      'group_emoji', target_group.emoji,
      'status', 'already_member'
    );
  END IF;

  -- Add as member
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (target_group.id, auth.uid(), 'member');

  RETURN json_build_object(
    'group_id', target_group.id,
    'group_name', target_group.name,
    'group_emoji', target_group.emoji,
    'status', 'joined'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ─── 3. CREATE EXPENSE WITH SPLITS (ATOMIC) ────────────────
-- This is the ONLY way to create expenses. It validates:
-- a) Caller is a group member
-- b) paid_by is a group member
-- c) EVERY user in splits is a group member
-- d) Split amounts sum exactly to expense amount
-- Then inserts expense + all splits in one atomic transaction.
--
-- CRITICAL: Do NOT use a row-level trigger for split validation.
-- A trigger fires per-row, meaning the first split insert would
-- fail validation (e.g., $10 != $30 total) before the other
-- splits can be inserted. This RPC avoids that entirely.
CREATE OR REPLACE FUNCTION public.create_expense_with_splits(
  p_group_id UUID,
  p_description TEXT,
  p_amount INTEGER,
  p_currency TEXT,
  p_category TEXT,
  p_paid_by UUID,
  p_split_method TEXT,
  p_date DATE,
  p_notes TEXT DEFAULT NULL,
  p_splits JSONB  -- [{"user_id": "uuid", "amount": 1000}, ...]
)
RETURNS UUID AS $$
DECLARE
  new_expense_id UUID;
  split_total INTEGER;
  split_record JSONB;
BEGIN
  -- ── VALIDATION 1: Caller must be a group member ──
  IF NOT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'You are not a member of this group';
  END IF;

  -- ── VALIDATION 2: paid_by must be a group member ──
  IF NOT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id AND user_id = p_paid_by
  ) THEN
    RAISE EXCEPTION 'Payer is not a member of this group';
  END IF;

  -- ── VALIDATION 3: Every split user must be a group member ──
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_splits) AS s
    WHERE NOT EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = p_group_id
      AND user_id = (s->>'user_id')::UUID
    )
  ) THEN
    RAISE EXCEPTION 'One or more split users are not members of this group';
  END IF;

  -- ── VALIDATION 4: Splits must sum exactly to expense amount ──
  SELECT COALESCE(SUM((s->>'amount')::INTEGER), 0)
  INTO split_total
  FROM jsonb_array_elements(p_splits) AS s;

  IF split_total != p_amount THEN
    RAISE EXCEPTION 'Split total (%) does not equal expense amount (%)',
      split_total, p_amount;
  END IF;

  -- ── INSERT EXPENSE ──
  INSERT INTO public.expenses (
    group_id, description, amount, currency, category,
    paid_by, split_method, date, notes, created_by
  ) VALUES (
    p_group_id, p_description, p_amount, p_currency, p_category,
    p_paid_by, p_split_method, p_date, p_notes, auth.uid()
  ) RETURNING id INTO new_expense_id;

  -- ── INSERT ALL SPLITS ATOMICALLY ──
  FOR split_record IN SELECT * FROM jsonb_array_elements(p_splits)
  LOOP
    INSERT INTO public.expense_splits (expense_id, user_id, amount)
    VALUES (
      new_expense_id,
      (split_record->>'user_id')::UUID,
      (split_record->>'amount')::INTEGER
    );
  END LOOP;

  RETURN new_expense_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ─── 4. DELETE USER ACCOUNT ────────────────────────────────
-- Apple App Store Review Guideline 5.1.1 REQUIRES this.
-- Without it, your app WILL be rejected.
-- Cascades through all tables, then deletes the auth user.
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  -- Remove from all groups
  DELETE FROM public.group_members WHERE user_id = uid;

  -- Delete expenses created by this user
  -- (splits cascade via ON DELETE CASCADE on expense_id)
  DELETE FROM public.expenses WHERE created_by = uid;

  -- Delete settlements involving this user
  DELETE FROM public.settlements WHERE from_user_id = uid OR to_user_id = uid;

  -- Delete import jobs
  DELETE FROM public.import_jobs WHERE user_id = uid;

  -- Delete profile (cascades from auth.users FK)
  DELETE FROM public.profiles WHERE id = uid;

  -- Delete the auth user (requires SECURITY DEFINER)
  DELETE FROM auth.users WHERE id = uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ─── 5. GET GROUP INFO BY SHARE CODE (for invite page) ─────
-- Used by the Edge Function to render the invite landing page.
-- Returns minimal, non-sensitive group info (no member emails).
CREATE OR REPLACE FUNCTION public.get_group_preview(code TEXT)
RETURNS JSON AS $$
DECLARE
  result RECORD;
  member_count INTEGER;
BEGIN
  SELECT id, name, emoji, currency INTO result
  FROM public.groups WHERE share_code = code;

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Group not found');
  END IF;

  SELECT COUNT(*) INTO member_count
  FROM public.group_members WHERE group_id = result.id;

  RETURN json_build_object(
    'name', result.name,
    'emoji', result.emoji,
    'currency', result.currency,
    'member_count', member_count
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

# ============================================================
# SUPABASE EDGE FUNCTIONS
# ============================================================

## Edge Function 1: Invite Page (`supabase/functions/invite-page/index.ts`)

Serves a server-rendered HTML page when someone clicks
`https://fairshare.app/join/ABCD1234`. This is the viral hook
that makes invite links look like rich, branded cards in
WhatsApp/iMessage instead of bare URLs.

```typescript
/**
 * INVITE PAGE EDGE FUNCTION
 *
 * When a non-user clicks an invite link, this function:
 * 1. Looks up the group by share_code (via get_group_preview RPC)
 * 2. Renders a beautiful, minimal HTML page with:
 *    - Group name + emoji + member count
 *    - Open Graph meta tags (for rich link previews in messaging apps)
 *    - App Store / Play Store download buttons
 *    - Deep link attempt (opens app if installed)
 * 3. Returns with aggressive CDN cache headers
 *
 * CRITICAL: Include Cache-Control headers to avoid cold-start latency.
 * After the first click, the CDN serves cached HTML globally in <50ms.
 *
 * CRITICAL: Include OG meta tags. Without them, WhatsApp/iMessage
 * shows a bare URL. With them, it shows a branded card that
 * dramatically increases tap-through rate.
 *
 * Response headers MUST include:
 *   Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400
 *   Content-Type: text/html; charset=utf-8
 *
 * The HTML should include these OG tags (filled dynamically):
 *   <meta property="og:title" content="Join {groupEmoji} {groupName} on FairShare" />
 *   <meta property="og:description" content="{memberCount} members splitting expenses" />
 *   <meta property="og:image" content="https://fairshare.app/og-card.png" />
 *   <meta property="og:url" content="https://fairshare.app/join/{shareCode}" />
 *
 * The page body should show:
 *   - FairShare logo
 *   - "{emoji} {groupName}" heading
 *   - "{memberCount} members" subtitle
 *   - "Open in FairShare" button (deep link attempt)
 *   - "Download for iOS" / "Download for Android" buttons
 *   - "FairShare — Split expenses. Not friendships." tagline
 *
 * Style: Dark background (#000), coral accent (#FF6B4A), Space Grotesk font.
 * Keep it under 5KB of HTML. No external JS dependencies.
 */
```

## Edge Function 2: CSV Import (`supabase/functions/import-csv/index.ts`)

Processes Splitwise CSV exports server-side. The mobile app
uploads the CSV to Supabase Storage, which triggers this function.

```typescript
/**
 * CSV IMPORT EDGE FUNCTION
 *
 * Flow:
 * 1. Mobile app picks CSV via expo-document-picker
 * 2. Mobile app uploads to Supabase Storage bucket: imports/{userId}/{timestamp}.csv
 * 3. Mobile app creates an import_jobs row with status='processing'
 * 4. Mobile app calls this Edge Function with: { jobId, filePath, userId }
 * 5. Edge Function downloads CSV from Storage
 * 6. Parses using Deno streaming (NOT loading entire file into memory)
 * 7. For each row: creates expense + splits via create_expense_with_splits RPC
 * 8. Updates import_jobs.processed_rows every 50 rows (for progress UI)
 * 9. On completion: sets status='completed', sends push notification
 * 10. On failure: sets status='failed' with error_message
 *
 * AUTHENTICATION:
 * The Edge Function receives the user's JWT from the Authorization header.
 * It uses this to create an authenticated Supabase client, ensuring:
 * - Expenses are created under the correct user
 * - RLS policies are respected
 * - The create_expense_with_splits RPC runs as the correct auth.uid()
 *
 * Example auth setup:
 *   const authHeader = req.headers.get('Authorization');
 *   const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
 *     global: { headers: { Authorization: authHeader } }
 *   });
 *
 * STREAMING:
 * Use Deno's built-in streaming to process CSV chunk-by-chunk.
 * This enables progress tracking and graceful error handling.
 * If row 500 of 1000 fails, the first 499 are already saved.
 *
 * SPLITWISE CSV FORMAT:
 * Columns: Date, Description, Category, Cost, Currency,
 *          [Person1], [Person2], [Person3], ...
 * Person columns contain that person's share (positive = they owe).
 *
 * MEMBER MAPPING:
 * - Match CSV column names to existing group members by display_name
 * - Unmatched names: skip those splits, log as warning
 * - Create expenses in a single target group (chosen by user before upload)
 *
 * SCOPE FOR MVP:
 * - Handle the 80% case (standard Splitwise CSV format)
 * - Skip rows with parsing errors, continue with the rest
 * - Log skipped rows in the import_jobs error_message field
 * - Don't try to auto-detect groups or handle multi-currency rows
 */
```

## Mobile-side CSV upload (`src/services/splitwiseImport.ts`):

```typescript
/**
 * CLIENT-SIDE CSV IMPORT SERVICE
 *
 * This does NOT parse the CSV. It only:
 * 1. Opens document picker (expo-document-picker, filter: .csv)
 * 2. Uploads the file to Supabase Storage: imports/{userId}/{timestamp}.csv
 * 3. Creates an import_jobs row
 * 4. Calls the import-csv Edge Function with the user's auth token
 * 5. Polls import_jobs every 2 seconds to show progress
 * 6. Shows progress UI: "Importing... 247/512 expenses"
 * 7. Shows success/failure message when done
 *
 * CRITICAL: Pass the user's auth token to the Edge Function:
 *   const { data: { session } } = await supabase.auth.getSession();
 *   await fetch(EDGE_FUNCTION_URL, {
 *     method: 'POST',
 *     headers: {
 *       'Authorization': `Bearer ${session.access_token}`,
 *       'Content-Type': 'application/json',
 *     },
 *     body: JSON.stringify({ jobId, filePath, groupId }),
 *   });
 */
```

# ============================================================
# CORE ALGORITHMS
# ============================================================

## Split Calculator (`src/utils/splitCalculator.ts`)

```typescript
/**
 * ALL AMOUNTS IN CENTS (integers). Never use floating point for money.
 *
 * Equal split: Divide total evenly, distribute remainder cents using
 * "largest remainder" method so every split sums exactly to the total.
 *
 * Exact split: User specifies each person's amount.
 * Validate that splits sum to total before saving.
 *
 * Percentage split: User specifies each person's percentage.
 * Convert percentages to cent amounts with remainder distribution.
 * Validate that percentages sum to exactly 100 before saving.
 */

interface SplitInput {
  totalCents: number;
  memberIds: string[];
  method: 'equal' | 'exact' | 'percentage';
  exactAmounts?: Record<string, number>;    // userId -> cents (for exact)
  percentages?: Record<string, number>;      // userId -> percentage (for percentage, e.g. 60, 40)
}

interface SplitResult {
  userId: string;
  amountCents: number;
}

export function calculateSplit(input: SplitInput): SplitResult[] {
  // ─── EXACT SPLIT ──────────────────────────────────────────
  if (input.method === 'exact' && input.exactAmounts) {
    return input.memberIds.map(id => ({
      userId: id,
      amountCents: input.exactAmounts![id] || 0,
    }));
  }

  // ─── PERCENTAGE SPLIT ─────────────────────────────────────
  if (input.method === 'percentage' && input.percentages) {
    // Calculate raw cent amounts from percentages
    const rawAmounts = input.memberIds.map(id => ({
      userId: id,
      raw: (input.totalCents * (input.percentages![id] || 0)) / 100,
    }));

    // Floor each amount and track remainders
    const floored = rawAmounts.map(r => ({
      userId: r.userId,
      amountCents: Math.floor(r.raw),
      remainder: r.raw - Math.floor(r.raw),
    }));

    // Distribute remainder cents to those with the largest fractional parts
    const totalFloored = floored.reduce((sum, f) => sum + f.amountCents, 0);
    let remaining = input.totalCents - totalFloored;

    // Sort by remainder descending to give extra cents to largest remainders
    const sorted = [...floored].sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < remaining; i++) {
      sorted[i].amountCents += 1;
    }

    return input.memberIds.map(id => ({
      userId: id,
      amountCents: sorted.find(s => s.userId === id)!.amountCents,
    }));
  }

  // ─── EQUAL SPLIT (default) ────────────────────────────────
  const count = input.memberIds.length;
  const base = Math.floor(input.totalCents / count);
  const remainder = input.totalCents - (base * count);

  return input.memberIds.map((id, index) => ({
    userId: id,
    amountCents: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * FRONTEND VALIDATION FOR EXACT SPLITS
 *
 * The AddExpenseScreen must call this before enabling the "Add Expense" button.
 * Show real-time feedback as the user types:
 * - "₹50 remaining" (in warning yellow)
 * - "₹30 over" (in error red)
 * - "✓ Splits match" (in success green)
 *
 * The "Add Expense" button should be DISABLED until this returns 0.
 */
export function getExactSplitDifference(
  totalCents: number,
  splits: Record<string, number>
): number {
  const splitTotal = Object.values(splits).reduce((sum, amt) => sum + amt, 0);
  return totalCents - splitTotal; // Positive = remaining, Negative = over
}

/**
 * FRONTEND VALIDATION FOR PERCENTAGE SPLITS
 *
 * Show real-time feedback as the user types percentages:
 * - "40% remaining" (in warning yellow)
 * - "10% over" (in error red)
 * - "✓ Percentages total 100%" (in success green)
 *
 * Also show the calculated dollar amounts next to each percentage
 * so the user can verify: "60% → $52.50"
 *
 * The "Add Expense" button should be DISABLED until this returns 0.
 */
export function getPercentageSplitDifference(
  percentages: Record<string, number>
): number {
  const total = Object.values(percentages).reduce((sum, pct) => sum + pct, 0);
  return 100 - total; // Positive = remaining, Negative = over
}
```

## Debt Simplifier (`src/utils/debtSimplifier.ts`)

```typescript
/**
 * Minimize the number of transactions needed to settle all debts.
 *
 * Algorithm:
 * 1. Calculate net balance for each person across all expenses
 * 2. Separate into creditors (positive) and debtors (negative)
 * 3. Greedily match largest debtor to largest creditor
 * 4. Result: at most N-1 transactions (vs N*(N-1)/2 naive)
 */

import { Balance, SimplifiedDebt } from '../types/models';

export function simplifyDebts(balances: Balance[]): SimplifiedDebt[] {
  const debts: SimplifiedDebt[] = [];

  const creditors = balances
    .filter(b => b.amount > 0)
    .map(b => ({ ...b }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = balances
    .filter(b => b.amount < 0)
    .map(b => ({ ...b, amount: Math.abs(b.amount) }))
    .sort((a, b) => b.amount - a.amount);

  let i = 0, j = 0;
  while (i < creditors.length && j < debtors.length) {
    const amount = Math.min(creditors[i].amount, debtors[j].amount);

    if (amount > 0) {
      debts.push({
        from: {
          userId: debtors[j].userId,
          displayName: debtors[j].displayName,
          avatarUrl: debtors[j].avatarUrl,
        },
        to: {
          userId: creditors[i].userId,
          displayName: creditors[i].displayName,
          avatarUrl: creditors[i].avatarUrl,
        },
        amount,
      });
    }

    creditors[i].amount -= amount;
    debtors[j].amount -= amount;

    if (creditors[i].amount === 0) i++;
    if (debtors[j].amount === 0) j++;
  }

  return debts;
}
```

# ============================================================
# SCREEN SPECIFICATIONS — MVP ONLY
# ============================================================

## Screen 1: Welcome / Onboarding (WelcomeScreen.tsx)

3 swipeable cards, then auth. Keep it SHORT.

Slide 1: "Split expenses. Not friendships."
- Illustration: Two people high-fiving with a receipt floating between them
- Subtitle: "Track who owes what — effortlessly"

Slide 2: "No limits. No ads. No BS."
- Illustration: A broken chain / liberation visual
- Subtitle: "Unlike other apps, the basics are actually free"

Slide 3: "You're early 🎉" (ONLY if founding member slots available)
- Dynamic counter: "347 of 500 founding member spots claimed"
- Subtitle: "Sign up now and get Pro features free. Forever."
- BIG CTA: "Claim My Founding Spot"

If founding member slots are full, Slide 3 becomes:
"Ready to split smarter?"
- CTA: "Get Started — It's Free"

## Screen 2: Auth (AuthScreen.tsx)

Single screen with toggle between Login/Signup.
- "Continue with Google" button (primary, large)
- "Continue with Apple" button (secondary)
- Email/password as fallback
- Minimal — no more than 2 taps to get in

## Screen 3: Home Dashboard (HomeScreen.tsx)

**Header:**
- "FairShare" wordmark (Space Grotesk bold) + avatar on right
- If founding member: small "✨ Founding Member — Pro Forever" badge

**Balance Hero Card (top):**
- Full-width card with gradient background
- Large animated number: overall balance
- If positive (owed to you): mint green gradient, "You are owed $XX.XX"
- If negative (you owe): warm red gradient, "You owe $XX.XX"
- If zero: neutral, "You're all settled up! ✨"
- Tap to see per-person breakdown

**Quick Actions Row:**
- Three pill buttons horizontally:
  - "➕ Add" (brand coral gradient)
  - "💰 Settle" (mint gradient)
  - "👥 New Group" (outlined)

**Recent Activity:**
- Vertical list of latest 10 activities across all groups
- Each row: avatar + "Alex added $34 for Groceries in Weekend Trip" + time ago
- Tap → navigates to that expense in its group
- Empty state: friendly illustration + "Add your first expense to get started"

**Groups Preview (if space):**
- Horizontal scrollable chips showing group names + emoji + your balance
- Tap → group detail

## Screen 4: Groups List (GroupsScreen.tsx)

- List of all groups, sorted by most recently active
- Each card shows: emoji + name, member count (overlapping avatars), your balance (colored)
- FAB or header button: "+ New Group"
- Search bar at top (filter by name)
- Swipe left on group → archive

## Screen 5: Create Group (CreateGroupScreen.tsx)

- Group name (required)
- Emoji picker (grid of 20 common emojis, or custom)
- Currency selector (dropdown, defaults to user's currency)
- "Add Members" section:
  - Search existing friends
  - OR generate shareable invite link (the VIRAL HOOK)
  - Share link via: WhatsApp, SMS, Copy Link, QR Code
- "Create" button

**The invite link is CRITICAL. It should be:**
`https://fairshare.app/join/ABCD1234`

When opened:
- On mobile with app installed: deep link → app opens, calls join_group_by_code()
- On mobile without app: Edge Function renders invite page → App Store / Play Store
- On desktop: Edge Function renders invite page → App Store links

## Screen 6: Group Detail (GroupDetailScreen.tsx)

**Header:** Group emoji + name + settings gear
**Balance Section:**
- Horizontal scroll of member balance bubbles
- Your balance prominently displayed
- "Settle Up" button if you owe someone

**Expense List:**
- Chronological (newest first)
- Each row: category emoji + description + amount + "Paid by [Name]" + date
- Your share shown in smaller text below
- Tap → expense detail
- Pull-to-refresh

**FAB:** "+ Add Expense" (always visible, bottom-right)

**Bottom: "Invite More People" link (always visible — viral hook)**

## Screen 7: Add Expense (AddExpenseScreen.tsx)

**This is the most-used screen. It MUST be fast and beautiful.**

- **Amount input:** Large, centered, with currency symbol. Numeric keypad.
  Built-in calculator (tap amount to toggle calculator mode).
- **Description:** Auto-suggest based on recent descriptions.
  Smart defaults: if you type "uber", category auto-selects Transport.
- **Paid by:** Row of member avatars. Tap to select who paid. Default: you.
- **Split between:** Member list with checkboxes (all checked by default).
  - **Three toggle buttons:** `[Equal]  [Exact]  [Percentage]`
  - **"Equal" toggle (default)** — shows per-person amount below
  - **"Exact" toggle** — shows dollar amount input field per person with:
    - **Real-time sum validation** using getExactSplitDifference()
    - Running total displayed: "₹750 of ₹1000 assigned"
    - Remaining amount shown in yellow: "₹250 remaining"
    - Over-assigned shown in red: "₹50 over — reduce splits"
    - **"Add Expense" button DISABLED until difference === 0**
    - When balanced: green checkmark "✓ Splits match"
  - **"Percentage" toggle** — shows percentage input field per person with:
    - **Real-time percentage validation** using getPercentageSplitDifference()
    - Each field shows: `[60%]  → ₹600.00` (live dollar conversion)
    - Running total displayed: "60% of 100% assigned"
    - Remaining shown in yellow: "40% remaining"
    - Over-assigned shown in red: "10% over — reduce percentages"
    - **"Add Expense" button DISABLED until percentages total exactly 100%**
    - When balanced: green checkmark "✓ Percentages total 100%"
    - The app converts percentages to cent amounts using calculateSplit()
      with penny-perfect remainder distribution before calling the RPC
- **Category:** Scrollable row of emoji buttons (from CATEGORIES map).
- **Date:** Defaults to today. Tap to change.
- **Notes:** Optional, collapsed by default.
- **"Add Expense" button:** Full-width gradient, with haptic feedback on press.
  Calls supabase.rpc('create_expense_with_splits', {...}).
  After save: brief success animation (check mark scale-in), navigate back to group.

**Design detail:** The entire screen should feel like adding a message in a chat app — fast, fluid, one-thumb-friendly.

## Screen 8: Settle Up (SettleUpScreen.tsx)

Shows simplified debts for the current group:
- "You owe Alex $23.50"
- "Mike owes you $15.00"

Each debt has action buttons:
- "Record Cash Payment" (manual confirmation)
- "Pay with UPI" (opens UPI deep link: `upi://pay?pa=...&am=23.50`)
- "Pay with PayPal" (opens PayPal.me link)
- "Remind" (sends push notification to the person)

**On settlement recorded:**
- Confetti animation (react-native-reanimated based, NOT Lottie — keep bundle small)
- Haptic success feedback
- Balance updates immediately

## Screen 9: Profile (ProfileScreen.tsx)

- Avatar + name + email
- **"Pro Status" card:**
  - If founding member: "✨ Founding Member — Pro Forever" with celebration badge
  - If free user: "Upgrade to Pro" with Trip Pass / Monthly / Annual / Lifetime options
  - If pro subscriber: expiry date + manage button
- **Settings:**
  - Default currency
  - Dark/Light/System theme toggle
  - Notification preferences
  - "Import from Splitwise" → opens CSV file picker → uploads to Edge Function
  - "Share FairShare" (invite link)
  - "Rate Us" (app store link)
  - "Support" (email link)
  - Sign out
  - **"Delete Account"** (red text, at bottom)
    → Opens DeleteAccountScreen

## Screen 10: Delete Account (DeleteAccountScreen.tsx)

**REQUIRED by Apple App Store Review Guideline 5.1.1.**
Without this screen, the app WILL be rejected.

- Warning text: "This will permanently delete your account, remove you from
  all groups, and delete all your expenses. This action cannot be undone."
- "I understand" checkbox
- "Delete My Account" button (red, disabled until checkbox checked)
- On confirm: calls supabase.rpc('delete_user_account')
- On success: sign out and navigate to WelcomeScreen
- "Cancel" link to go back

# ============================================================
# THE VIRAL LOOP — TECHNICAL IMPLEMENTATION
# ============================================================

## Share Link System (`src/utils/sharing.ts`)

When a user creates a group or adds an expense, generate share messages:

```typescript
export function generateGroupInviteLink(shareCode: string): string {
  return `https://fairshare.app/join/${shareCode}`;
}

export function generateExpenseShareMessage(
  expense: { description: string; amount: number; currency: string },
  group: { name: string; shareCode: string },
  recipientName: string,
  owedAmount: number
): string {
  const formattedAmount = formatCurrency(owedAmount, expense.currency);
  const link = generateGroupInviteLink(group.shareCode);

  return (
    `💸 ${recipientName}, you owe ${formattedAmount} for "${expense.description}" ` +
    `in ${group.name}.\n\n` +
    `View details & settle up: ${link}`
  );
}

export async function shareToWhatsApp(message: string): Promise<void> {
  const url = `whatsapp://send?text=${encodeURIComponent(message)}`;
  await Linking.openURL(url);
}

export async function shareViaSMS(message: string, phone?: string): Promise<void> {
  const url = phone
    ? `sms:${phone}?body=${encodeURIComponent(message)}`
    : `sms:?body=${encodeURIComponent(message)}`;
  await Linking.openURL(url);
}
```

## Push Notifications — Every Expense is an Ad

When someone adds an expense, ALL group members get a push notification:

```
🍕 Alex added $45 for "Pizza Night" in Weekend Trip
Your share: $11.25
```

When someone requests settlement:

```
💸 Alex is requesting $23.50 from you in Weekend Trip
Tap to settle up →
```

These notifications are FREE advertising to every member of every group.

# ============================================================
# PRICING & MONETIZATION — REVENUECAT SETUP
# ============================================================

## RevenueCat Configuration (`src/config/revenueCat.ts`)

```typescript
/**
 * Initialize RevenueCat on app startup.
 * Configure these products in BOTH RevenueCat dashboard AND App Store Connect:
 *
 * | Product ID                | Type                       | USD    | INR    |
 * |---------------------------|----------------------------|--------|--------|
 * | fairshare_trip_pass       | Non-renewing subscription  | $2.99  | ₹249   |
 * | fairshare_pro_monthly     | Auto-renewable subscription| $3.99  | ₹149   |
 * | fairshare_pro_annual      | Auto-renewable subscription| $24.99 | ₹999   |
 * | fairshare_pro_lifetime    | Non-consumable             | $39.99 | ₹2499  |
 *
 * Entitlement name in RevenueCat: "pro"
 * All four products grant the "pro" entitlement.
 *
 * On app startup:
 *   Purchases.configure({ apiKey: REVENUECAT_API_KEY });
 *   const customerInfo = await Purchases.getCustomerInfo();
 *   const isPro = customerInfo.entitlements.active['pro'] !== undefined;
 *
 * FOUNDING MEMBER OVERRIDE:
 * If user.isEarlyAdopter === true (from Supabase profile),
 * treat them as Pro regardless of RevenueCat entitlement status.
 * NEVER show the paywall to founding members.
 */
```

## Paywall Screen (shown when free user taps a Pro feature):

Don't use a generic paywall. Use contextual upsells:

```
"Want to convert currencies automatically?"
Go global with FairShare Pro.

[Trip Pass — $2.99 for 30 days]    ← Perfect for vacations
[Annual — $24.99/year]             ← Most popular (save 48%)
[Monthly — $3.99/month]
[Lifetime — $39.99 once]           ← Never pay again

All plans include: multi-currency with live rates,
spending analytics, receipt scanning (coming soon),
recurring expenses, and PDF/CSV export.

[Restore Purchase]
```

# ============================================================
# ANIMATION SPECIFICATIONS
# ============================================================

Use react-native-reanimated exclusively. NO Lottie (keeps bundle small).

1. **Balance number changes:** Animated counting from old to new value (300ms spring)
2. **Expense added:** Card slides up from bottom with spring, slight overshoot
3. **Settlement confetti:** 30 small colored circles burst from center, fade out over 1.5s
4. **Tab switch:** Shared element transition on balance amount
5. **Pull-to-refresh:** Custom spring with FairShare "F" logo that spins
6. **Haptics:** Light impact on button press, medium on expense save, success on settlement
7. **Skeleton loading:** Shimmer effect on cards while data loads (gray gradient sweep)
8. **Empty states:** Subtle float animation on illustration (translateY oscillation)

# ============================================================
# WHAT IS NOT IN THE MVP — HARD NO LIST
# ============================================================

Do NOT build any of these until after 1,000+ active users:

- ❌ Receipt scanning / OCR
- ❌ Voice expense input
- ❌ Spending analytics / charts
- ❌ Recurring expenses
- ❌ Multi-currency with live exchange rates
- ❌ Trip / Event / Household modes
- ❌ Group funds / wishlists
- ❌ Shares/weight-based split methods (e.g., 2x for adults, 1x for kids)
- ❌ Multiple payers per expense
- ❌ Offline-first with sync queue
- ❌ Full web app (only the Edge Function invite page for now)
- ❌ i18n / multiple languages

These are all GREAT features. But they belong in Phase 2-4, not the MVP.

# ============================================================
# BUILD ORDER — 6 WEEKS HALF-TIME (STARTING APRIL 1, 2026)
# ============================================================

Week 1 (Apr 1-7): Foundation
- Project setup + all dependencies (including RevenueCat)
- Theme system + all shared UI components
- Navigation structure
- Supabase config + auth (Google + Apple + email)
- Profile creation flow
- Run schema.sql (all tables, RLS, RPCs)

Week 2 (Apr 8-14): Groups + Viral Loop
- Create group screen
- Groups list screen
- Group detail screen (empty state)
- Share link generation + deep linking setup
- join_group_by_code() integration
- Deploy invite-page Edge Function

Week 3 (Apr 15-21): Expenses + Splits
- Add expense screen (the hero screen — make it beautiful)
- Expense detail screen
- Split calculator (equal + exact + percentage with real-time validation)
- create_expense_with_splits() RPC integration
- Expense list in group detail
- Balance calculation per group

Week 4 (Apr 22-28): Settlement + Home
- Settle up screen
- Debt simplification algorithm
- Settlement recording
- Home dashboard with activity feed
- Balance hero card

Week 5 (Apr 29 - May 5): Import + Notifications + Polish
- Push notifications (expense added, settlement request)
- Share messages (WhatsApp, SMS, clipboard)
- Confetti animation on settlement
- Deploy import-csv Edge Function
- Splitwise CSV upload flow + progress UI
- Haptic feedback everywhere

Week 6 (May 6-12): Launch Prep
- RevenueCat paywall + in-app purchases
- Founding member counter (500) + "Pro Forever" logic
- Profile screen with full settings
- Delete Account screen + RPC integration
- App Store screenshots + description
- TestFlight / internal testing
- Bug fixes
- Submit to App Store + Play Store

# ============================================================
# APP STORE LISTING
# ============================================================

**App Name:** FairShare — Split Expenses Free

**Subtitle:** No limits. No ads. The anti-Splitwise.

**Keywords:** split expenses, splitwise alternative, bill splitter, group expenses,
expense tracker, split bills, roommate expenses, travel expenses, IOU tracker,
settle up, expense sharing

**Description (first 3 lines matter most):**
"Tired of daily limits and paywalls just to split a pizza? FairShare is the free expense-splitting app that actually stays free. No ads. No daily limits. No BS.

Track shared expenses with roommates, trips, couples, and friends. Add expenses in seconds, see who owes what, and settle up with one tap via UPI, PayPal, or Venmo.

Switching from Splitwise? Import your data in one tap and pick up right where you left off.

🎉 Early bird special: The first 500 users get Pro features FREE. Forever. No catch."

**Screenshots (6 required):**
1. Home screen with balance hero card (shows "You are owed $127.50" in mint green)
2. Group detail with expense list (shows beautiful UI with emoji categories)
3. Add expense screen (shows amount input + equal/exact/percentage split selector)
4. Settle up screen with confetti moment
5. "No Limits vs Splitwise" comparison graphic
6. "First 500 founding members get Pro free forever" urgency slide

# ============================================================
# ARCHITECTURE SUMMARY — ALL 14 PATCHES INTEGRATED
# ============================================================
#
# This prompt has been stress-tested across 3 rounds of CTO-level
# debate between two AI models, plus v4 refinements from the founder.
#
# FROM ROUND 1:
# 1. ✅ RevenueCat SDK for in-app purchases (not raw StoreKit)
# 2. ✅ join_group_by_code() RPC with SECURITY DEFINER
# 3. ✅ Edge Function for invite page (not full web app)
#
# FROM ROUND 2:
# 4. ✅ CSV import processed server-side via Edge Function
# 5. ✅ Atomic create_expense_with_splits() RPC (no row-level trigger)
# 6. ✅ Frontend real-time split sum validation
# 7. ✅ Build starts April 1 (after MeetAI March 20 launch)
#
# FROM ROUND 3:
# 8. ✅ RPC validates paid_by AND all split users are group members
# 9. ✅ CDN cache headers + OG meta tags on invite page
# 10. ✅ Streaming CSV parser with progress tracking
# 11. ✅ Delete Account screen + RPC (Apple requirement 5.1.1)
# 12. ✅ Edge Function auth via JWT for CSV import
#
# FROM v4 REFINEMENTS:
# 13. ✅ Percentage split moved to FREE tier (3 split methods: equal, exact, percentage)
# 14. ✅ Founding members reduced to 500 (real scarcity, not inflated 5,000)
# ============================================================
