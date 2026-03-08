-- ============================================================
-- FAIRSHARE — SUPABASE SCHEMA (MVP v5)
-- ============================================================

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
  share_code TEXT UNIQUE NOT NULL,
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
-- Use create_expense_with_splits() RPC instead of direct inserts
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount INTEGER NOT NULL,           -- CENTS (never float for money)
  currency TEXT DEFAULT 'USD',
  category TEXT NOT NULL DEFAULT 'other',
  paid_by UUID REFERENCES public.profiles(id),
  split_method TEXT DEFAULT 'equal' CHECK (split_method IN ('equal', 'exact', 'percentage')),
  receipt_url TEXT,                  -- Photo URL in Supabase Storage (optional)
  notes TEXT,
  date DATE DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES public.profiles(id),
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EXPENSE SPLITS ────────────────────────────────────────
-- Use create_expense_with_splits() RPC instead of direct inserts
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
  file_path TEXT NOT NULL,
  status TEXT DEFAULT 'uploading' CHECK (status IN ('uploading', 'processing', 'completed', 'failed')),
  total_rows INTEGER,
  processed_rows INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EXPENSE COMMENTS ──────────────────────────────────────
-- Mini chat thread on each expense for context and dispute resolution.
CREATE TABLE public.expense_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  expense_id UUID REFERENCES public.expenses(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ACTIVITIES (feed for Activities tab + Home preview) ───
-- Every action in the app inserts a row here. This powers both
-- the full Activities tab (infinite scroll) and the Home
-- Dashboard's "Recent Activity" preview (LIMIT 10).
CREATE TABLE public.activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id),
  type TEXT NOT NULL CHECK (type IN (
    'expense_added', 'expense_edited', 'expense_deleted',
    'settlement', 'member_joined', 'member_left',
    'comment_added', 'reminder_sent'
  )),
  expense_id UUID REFERENCES public.expenses(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}',        -- Type-specific details
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- metadata examples:
-- expense_added:  { "description": "Pizza Night", "amount": 4500, "currency": "INR", "category": "food" }
-- expense_edited: { "description": "Uber", "old_amount": 80000, "new_amount": 85000 }
-- settlement:     { "to_user_id": "uuid", "to_name": "Alex", "amount": 2250, "method": "upi" }
-- comment_added:  { "description": "Groceries", "comment_preview": "Includes cleaning supplies" }
-- reminder_sent:  { "to_user_id": "uuid", "to_name": "Mike", "amount": 1500 }


-- ═══════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════════

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

-- Profiles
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

-- Groups
CREATE POLICY "Members can view groups"
  ON public.groups FOR SELECT USING (
    id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );
CREATE POLICY "Auth users can create groups"
  ON public.groups FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Group members
CREATE POLICY "Members can view group members"
  ON public.group_members FOR SELECT USING (
    group_id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );
CREATE POLICY "No direct group member inserts"
  ON public.group_members FOR INSERT WITH CHECK (false);

-- Expenses
CREATE POLICY "Members can view expenses"
  ON public.expenses FOR SELECT USING (
    group_id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );
CREATE POLICY "Creator can soft-delete expenses"
  ON public.expenses FOR UPDATE USING (created_by = auth.uid());

-- Splits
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

-- Import jobs
CREATE POLICY "Users can view own import jobs"
  ON public.import_jobs FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create import jobs"
  ON public.import_jobs FOR INSERT WITH CHECK (user_id = auth.uid());

-- Expense comments: group members can view and create
CREATE POLICY "Members can view expense comments"
  ON public.expense_comments FOR SELECT USING (
    expense_id IN (
      SELECT id FROM public.expenses WHERE group_id IN (
        SELECT group_id FROM public.group_members WHERE user_id = auth.uid()
      )
    )
  );
CREATE POLICY "Members can create expense comments"
  ON public.expense_comments FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    expense_id IN (
      SELECT id FROM public.expenses WHERE group_id IN (
        SELECT group_id FROM public.group_members WHERE user_id = auth.uid()
      )
    )
  );

-- Activities: group members only
CREATE POLICY "Members can view activities"
  ON public.activities FOR SELECT USING (
    group_id IN (SELECT group_id FROM public.group_members WHERE user_id = auth.uid())
  );


-- ═══════════════════════════════════════════════════════════
-- INDEXES
-- ═══════════════════════════════════════════════════════════

CREATE INDEX idx_expenses_group ON public.expenses(group_id, date DESC);
CREATE INDEX idx_expenses_description ON public.expenses(group_id, description);  -- For expense search
CREATE INDEX idx_group_members_user ON public.group_members(user_id);
CREATE INDEX idx_group_members_group ON public.group_members(group_id);
CREATE INDEX idx_splits_expense ON public.expense_splits(expense_id);
CREATE INDEX idx_splits_user ON public.expense_splits(user_id);
CREATE INDEX idx_settlements_group ON public.settlements(group_id);
CREATE INDEX idx_groups_share_code ON public.groups(share_code);
CREATE INDEX idx_import_jobs_user ON public.import_jobs(user_id);
CREATE INDEX idx_comments_expense ON public.expense_comments(expense_id, created_at);
CREATE INDEX idx_activities_group ON public.activities(group_id, created_at DESC);
CREATE INDEX idx_activities_actor ON public.activities(actor_id, created_at DESC);


-- ═══════════════════════════════════════════════════════════
-- RPC FUNCTIONS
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
CREATE OR REPLACE FUNCTION public.join_group_by_code(code TEXT)
RETURNS JSON AS $$
DECLARE
  target_group RECORD;
  existing RECORD;
BEGIN
  SELECT id, name, emoji, currency INTO target_group
  FROM public.groups WHERE share_code = code;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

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
  p_splits JSONB
)
RETURNS UUID AS $$
DECLARE
  new_expense_id UUID;
  split_total INTEGER;
  split_record JSONB;
BEGIN
  -- Caller must be a group member
  IF NOT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'You are not a member of this group';
  END IF;

  -- paid_by must be a group member
  IF NOT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id AND user_id = p_paid_by
  ) THEN
    RAISE EXCEPTION 'Payer is not a member of this group';
  END IF;

  -- Every split user must be a group member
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

  -- Splits must sum exactly to expense amount
  SELECT COALESCE(SUM((s->>'amount')::INTEGER), 0)
  INTO split_total
  FROM jsonb_array_elements(p_splits) AS s;

  IF split_total != p_amount THEN
    RAISE EXCEPTION 'Split total (%) does not equal expense amount (%)',
      split_total, p_amount;
  END IF;

  -- Insert expense
  INSERT INTO public.expenses (
    group_id, description, amount, currency, category,
    paid_by, split_method, date, notes, created_by
  ) VALUES (
    p_group_id, p_description, p_amount, p_currency, p_category,
    p_paid_by, p_split_method, p_date, p_notes, auth.uid()
  ) RETURNING id INTO new_expense_id;

  -- Insert all splits atomically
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


-- ─── 3b. UPDATE EXPENSE WITH SPLITS (ATOMIC) ──────────────
-- Used when editing an existing expense. Same validations as create.
-- Only the original creator can edit (enforced by RLS + this check).
-- Deletes old splits and inserts new ones atomically.
-- Also inserts an activity row for the edit.
CREATE OR REPLACE FUNCTION public.update_expense_with_splits(
  p_expense_id UUID,
  p_description TEXT,
  p_amount INTEGER,
  p_currency TEXT,
  p_category TEXT,
  p_paid_by UUID,
  p_split_method TEXT,
  p_date DATE,
  p_notes TEXT DEFAULT NULL,
  p_receipt_url TEXT DEFAULT NULL,
  p_splits JSONB
)
RETURNS UUID AS $$
DECLARE
  existing_expense RECORD;
  split_total INTEGER;
  split_record JSONB;
BEGIN
  -- Fetch existing expense and verify ownership
  SELECT * INTO existing_expense FROM public.expenses
  WHERE id = p_expense_id AND created_by = auth.uid() AND is_deleted = false;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Expense not found or you are not the creator';
  END IF;

  -- Same 4 validations as create
  IF NOT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = existing_expense.group_id AND user_id = auth.uid()
  ) THEN RAISE EXCEPTION 'You are not a member of this group'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = existing_expense.group_id AND user_id = p_paid_by
  ) THEN RAISE EXCEPTION 'Payer is not a member of this group'; END IF;

  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_splits) AS s
    WHERE NOT EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = existing_expense.group_id
      AND user_id = (s->>'user_id')::UUID
    )
  ) THEN RAISE EXCEPTION 'One or more split users are not members of this group'; END IF;

  SELECT COALESCE(SUM((s->>'amount')::INTEGER), 0) INTO split_total
  FROM jsonb_array_elements(p_splits) AS s;

  IF split_total != p_amount THEN
    RAISE EXCEPTION 'Split total (%) does not equal expense amount (%)', split_total, p_amount;
  END IF;

  -- UPDATE expense
  UPDATE public.expenses SET
    description = p_description, amount = p_amount, currency = p_currency,
    category = p_category, paid_by = p_paid_by, split_method = p_split_method,
    date = p_date, notes = p_notes, receipt_url = p_receipt_url
  WHERE id = p_expense_id;

  -- DELETE old splits, INSERT new ones
  DELETE FROM public.expense_splits WHERE expense_id = p_expense_id;

  FOR split_record IN SELECT * FROM jsonb_array_elements(p_splits)
  LOOP
    INSERT INTO public.expense_splits (expense_id, user_id, amount)
    VALUES (p_expense_id, (split_record->>'user_id')::UUID, (split_record->>'amount')::INTEGER);
  END LOOP;

  -- LOG activity
  INSERT INTO public.activities (group_id, actor_id, type, expense_id, metadata)
  VALUES (
    existing_expense.group_id, auth.uid(), 'expense_edited', p_expense_id,
    jsonb_build_object(
      'description', p_description,
      'old_amount', existing_expense.amount,
      'new_amount', p_amount
    )
  );

  RETURN p_expense_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ─── 4. DELETE USER ACCOUNT ────────────────────────────────
-- Required by Apple App Store Review Guideline 5.1.1
CREATE OR REPLACE FUNCTION public.delete_user_account()
RETURNS void AS $$
DECLARE
  uid UUID := auth.uid();
BEGIN
  DELETE FROM public.group_members WHERE user_id = uid;
  DELETE FROM public.expenses WHERE created_by = uid;
  DELETE FROM public.settlements WHERE from_user_id = uid OR to_user_id = uid;
  DELETE FROM public.import_jobs WHERE user_id = uid;
  DELETE FROM public.profiles WHERE id = uid;
  DELETE FROM auth.users WHERE id = uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ─── 5. GET GROUP INFO BY SHARE CODE (for invite page) ─────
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
