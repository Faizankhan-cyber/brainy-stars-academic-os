-- BSAOS Supabase Production Setup (Single-User / Academic In-Charge)
-- Run this script once in the Supabase Dashboard -> SQL Editor.

BEGIN;

-- 1. Allowlist of authorized school accounts (invite-only; public sign-up must remain OFF).
CREATE TABLE IF NOT EXISTS public.authorized_users (
  email text PRIMARY KEY CHECK (email = lower(trim(email))),
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'academic_in_charge',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Durable workspace state store for all BSAOS modules.
CREATE TABLE IF NOT EXISTS public.bsaos_workspace_state (
  state_key text PRIMARY KEY,
  payload jsonb NOT NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Enable strict Row-Level Security (RLS) on both tables.
ALTER TABLE public.authorized_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bsaos_workspace_state ENABLE ROW LEVEL SECURITY;

-- Helper function: true only if the signed-in user's email is active in authorized_users.
CREATE OR REPLACE FUNCTION public.is_authorized_bsaos_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.authorized_users
    WHERE email = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND is_active = true
  );
$$;

-- Policies for authorized_users (authenticated user can read their own allowlist row).
DROP POLICY IF EXISTS "authorized_users_select_self" ON public.authorized_users;
CREATE POLICY "authorized_users_select_self"
  ON public.authorized_users
  FOR SELECT
  TO authenticated
  USING (email = lower(coalesce(auth.jwt() ->> 'email', '')) AND is_active = true);

-- Policies for bsaos_workspace_state (only active authorized_users can read/write).
DROP POLICY IF EXISTS "workspace_state_select_authorized" ON public.bsaos_workspace_state;
CREATE POLICY "workspace_state_select_authorized"
  ON public.bsaos_workspace_state
  FOR SELECT
  TO authenticated
  USING (public.is_authorized_bsaos_user());

DROP POLICY IF EXISTS "workspace_state_insert_authorized" ON public.bsaos_workspace_state;
CREATE POLICY "workspace_state_insert_authorized"
  ON public.bsaos_workspace_state
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_authorized_bsaos_user());

DROP POLICY IF EXISTS "workspace_state_update_authorized" ON public.bsaos_workspace_state;
CREATE POLICY "workspace_state_update_authorized"
  ON public.bsaos_workspace_state
  FOR UPDATE
  TO authenticated
  USING (public.is_authorized_bsaos_user())
  WITH CHECK (public.is_authorized_bsaos_user());

DROP POLICY IF EXISTS "workspace_state_delete_authorized" ON public.bsaos_workspace_state;
CREATE POLICY "workspace_state_delete_authorized"
  ON public.bsaos_workspace_state
  FOR DELETE
  TO authenticated
  USING (public.is_authorized_bsaos_user());

COMMIT;

-- IMPORTANT: Replace with Arshiya Tabasum's real email address and run this INSERT:
-- INSERT INTO public.authorized_users (email, full_name, role)
-- VALUES ('arshiya@brainystars.edu.in', 'Arshiya Tabasum', 'academic_in_charge')
-- ON CONFLICT (email) DO UPDATE SET is_active = true;
