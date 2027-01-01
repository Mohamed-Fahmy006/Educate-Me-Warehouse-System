-- Educate Me Foundation — Programs Inventory Management System
-- Migration 001: Initial Relational Schema (PostgreSQL / Supabase)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMERATIONS
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('manager', 'inventory_officer', 'staff');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE item_category AS ENUM ('consumable', 'durable_asset');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE item_condition AS ENUM ('new', 'used_good', 'used_fair', 'damaged');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE loan_status AS ENUM ('pending', 'approved', 'rejected', 'returned', 'overdue');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE audit_frequency AS ENUM ('monthly', 'quarterly');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE audit_status AS ENUM ('in_progress', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE guideline_scope AS ENUM ('warehouse', 'facility', 'handling', 'safety', 'audit', 'loan_policy');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE guideline_priority AS ENUM ('info', 'important', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- TABLES
-- ============================================================================

-- 1. Warehouses (Multi-branch master entity)
CREATE TABLE IF NOT EXISTS public.warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  address TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users (Profiles extending auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'staff',
  department TEXT NOT NULL DEFAULT 'Programs',
  warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_branch_required_for_non_managers CHECK (
    role = 'manager' OR warehouse_id IS NOT NULL
  )
);

-- 3. Items (Catalog of durable assets and consumable supplies)
CREATE TABLE IF NOT EXISTS public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  description TEXT,
  category item_category NOT NULL,
  quantity_total INTEGER NOT NULL CHECK (quantity_total >= 0),
  quantity_available INTEGER NOT NULL CHECK (quantity_available >= 0 AND quantity_available <= quantity_total),
  min_threshold INTEGER NOT NULL DEFAULT 5 CHECK (min_threshold >= 0),
  color TEXT,
  physical_properties JSONB NOT NULL DEFAULT '[]'::jsonb,
  condition item_condition NOT NULL DEFAULT 'new',
  is_reusable BOOLEAN NOT NULL DEFAULT true,
  storage_location TEXT NOT NULL,
  photo_url TEXT,
  item_guidelines TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Loan Requests (Formal custody transfer and usage requests)
CREATE TABLE IF NOT EXISTS public.loan_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  borrower_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  borrower_name TEXT NOT NULL,
  project_name TEXT NOT NULL,
  project_manager TEXT NOT NULL,
  loan_duration_days INTEGER NOT NULL CHECK (loan_duration_days > 0),
  requested_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_return_date DATE NOT NULL,
  actual_return_date DATE,
  status loan_status NOT NULL DEFAULT 'pending',
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  rejection_reason TEXT,
  notes TEXT,
  sop_acknowledged BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT loan_dates_valid CHECK (expected_return_date >= requested_date)
);

-- 5. Loan Request Items (Junction entity)
CREATE TABLE IF NOT EXISTS public.loan_request_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_request_id UUID NOT NULL REFERENCES public.loan_requests(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  quantity_requested INTEGER NOT NULL CHECK (quantity_requested > 0),
  quantity_issued INTEGER NOT NULL DEFAULT 0 CHECK (quantity_issued >= 0),
  return_condition item_condition,
  is_reusable_on_return BOOLEAN
);

-- 6. Inventory Audits (Monthly / Quarterly reconciliation sessions)
CREATE TABLE IF NOT EXISTS public.inventory_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  audit_period TEXT NOT NULL,
  frequency audit_frequency NOT NULL,
  conducted_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  audit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status audit_status NOT NULL DEFAULT 'in_progress',
  signed_off_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  signed_off_at TIMESTAMPTZ,
  summary_notes TEXT
);

-- 7. Audit Items (Item-level reconciliation counts)
CREATE TABLE IF NOT EXISTS public.audit_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id UUID NOT NULL REFERENCES public.inventory_audits(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  system_quantity INTEGER NOT NULL CHECK (system_quantity >= 0),
  physical_quantity INTEGER NOT NULL CHECK (physical_quantity >= 0),
  discrepancy INTEGER GENERATED ALWAYS AS (physical_quantity - system_quantity) STORED,
  recorded_condition TEXT NOT NULL,
  action_required TEXT
);

-- 8. Facility Guidelines (Global and branch-specific SOPs)
CREATE TABLE IF NOT EXISTS public.facility_guidelines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE CASCADE,
  scope guideline_scope NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  severity_or_priority guideline_priority NOT NULL DEFAULT 'info',
  requires_acknowledgment BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Audit Logs (Immutable compliance and security ledger)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES & TRIGGERS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_items_warehouse ON public.items(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items(category);
CREATE INDEX IF NOT EXISTS idx_loan_requests_warehouse ON public.loan_requests(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_loan_requests_borrower ON public.loan_requests(borrower_id);
CREATE INDEX IF NOT EXISTS idx_loan_requests_status ON public.loan_requests(status);
CREATE INDEX IF NOT EXISTS idx_inventory_audits_warehouse ON public.inventory_audits(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_items_updated_at ON public.items;
CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_guidelines_updated_at ON public.facility_guidelines;
CREATE TRIGGER trg_guidelines_updated_at
  BEFORE UPDATE ON public.facility_guidelines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
