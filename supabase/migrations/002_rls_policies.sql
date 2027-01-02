-- Educate Me Foundation — Programs Inventory Management System
-- Migration 002: Row Level Security (RLS) Policies & Storage Bucket

-- ============================================================================
-- ENABLE RLS ON ALL PUBLIC TABLES
-- ============================================================================
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_request_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facility_guidelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- HELPER SECURITY FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT role::TEXT FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.current_warehouse_id()
RETURNS UUID AS $$
  SELECT warehouse_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- ============================================================================
-- WAREHOUSES POLICIES
-- ============================================================================
DROP POLICY IF EXISTS warehouses_select_authenticated ON public.warehouses;
CREATE POLICY warehouses_select_authenticated ON public.warehouses
  FOR SELECT TO authenticated
  USING (true);

-- ============================================================================
-- USERS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS users_select_own_profile ON public.users;
CREATE POLICY users_select_own_profile ON public.users
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS users_select_scoped ON public.users;
CREATE POLICY users_select_scoped ON public.users
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'manager'
    OR (public.current_user_role() = 'inventory_officer' AND warehouse_id = public.current_warehouse_id())
  );

DROP POLICY IF EXISTS users_manage_by_manager ON public.users;
DROP POLICY IF EXISTS users_insert_by_manager ON public.users;
CREATE POLICY users_insert_by_manager ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'manager');

DROP POLICY IF EXISTS users_update_by_manager ON public.users;
CREATE POLICY users_update_by_manager ON public.users
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'manager')
  WITH CHECK (public.current_user_role() = 'manager');

DROP POLICY IF EXISTS users_delete_by_manager ON public.users;
CREATE POLICY users_delete_by_manager ON public.users
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'manager');

-- ============================================================================
-- ITEMS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS branch_view_items ON public.items;
CREATE POLICY branch_view_items ON public.items
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'manager'
    OR warehouse_id = public.current_warehouse_id()
  );

DROP POLICY IF EXISTS branch_officers_modify_items ON public.items;
CREATE POLICY branch_officers_modify_items ON public.items
  FOR ALL TO authenticated
  USING (
    public.current_user_role() = 'inventory_officer'
    AND warehouse_id = public.current_warehouse_id()
  )
  WITH CHECK (
    public.current_user_role() = 'inventory_officer'
    AND warehouse_id = public.current_warehouse_id()
  );

-- ============================================================================
-- LOAN REQUESTS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS branch_view_requests ON public.loan_requests;
CREATE POLICY branch_view_requests ON public.loan_requests
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'manager'
    OR (public.current_user_role() = 'inventory_officer' AND warehouse_id = public.current_warehouse_id())
    OR (auth.uid() = borrower_id AND warehouse_id = public.current_warehouse_id())
  );

DROP POLICY IF EXISTS branch_staff_create_requests ON public.loan_requests;
CREATE POLICY branch_staff_create_requests ON public.loan_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = borrower_id
    AND warehouse_id = public.current_warehouse_id()
    AND sop_acknowledged = true
  );

DROP POLICY IF EXISTS branch_officers_update_requests ON public.loan_requests;
CREATE POLICY branch_officers_update_requests ON public.loan_requests
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'inventory_officer'
    AND warehouse_id = public.current_warehouse_id()
  )
  WITH CHECK (
    public.current_user_role() = 'inventory_officer'
    AND warehouse_id = public.current_warehouse_id()
  );

-- ============================================================================
-- LOAN REQUEST ITEMS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS branch_view_loan_items ON public.loan_request_items;
CREATE POLICY branch_view_loan_items ON public.loan_request_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.loan_requests lr
      WHERE lr.id = loan_request_items.loan_request_id
        AND (
          public.current_user_role() = 'manager'
          OR (public.current_user_role() = 'inventory_officer' AND lr.warehouse_id = public.current_warehouse_id())
          OR (auth.uid() = lr.borrower_id AND lr.warehouse_id = public.current_warehouse_id())
        )
    )
  );

DROP POLICY IF EXISTS branch_insert_loan_items ON public.loan_request_items;
CREATE POLICY branch_insert_loan_items ON public.loan_request_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.loan_requests lr
      WHERE lr.id = loan_request_items.loan_request_id
        AND lr.borrower_id = auth.uid()
        AND lr.warehouse_id = public.current_warehouse_id()
    )
  );

DROP POLICY IF EXISTS branch_officers_update_loan_items ON public.loan_request_items;
CREATE POLICY branch_officers_update_loan_items ON public.loan_request_items
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.loan_requests lr
      WHERE lr.id = loan_request_items.loan_request_id
        AND public.current_user_role() = 'inventory_officer'
        AND lr.warehouse_id = public.current_warehouse_id()
    )
  );

-- ============================================================================
-- INVENTORY AUDITS & AUDIT ITEMS POLICIES
-- ============================================================================
DROP POLICY IF EXISTS branch_view_audits ON public.inventory_audits;
CREATE POLICY branch_view_audits ON public.inventory_audits
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'manager'
    OR (public.current_user_role() = 'inventory_officer' AND warehouse_id = public.current_warehouse_id())
  );

DROP POLICY IF EXISTS branch_officers_manage_audits ON public.inventory_audits;
CREATE POLICY branch_officers_manage_audits ON public.inventory_audits
  FOR ALL TO authenticated
  USING (
    public.current_user_role() = 'inventory_officer'
    AND warehouse_id = public.current_warehouse_id()
  )
  WITH CHECK (
    public.current_user_role() = 'inventory_officer'
    AND warehouse_id = public.current_warehouse_id()
  );

DROP POLICY IF EXISTS managers_sign_off_audits ON public.inventory_audits;
CREATE POLICY managers_sign_off_audits ON public.inventory_audits
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'manager')
  WITH CHECK (public.current_user_role() = 'manager');

DROP POLICY IF EXISTS branch_view_audit_items ON public.audit_items;
CREATE POLICY branch_view_audit_items ON public.audit_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.inventory_audits ia
      WHERE ia.id = audit_items.audit_id
        AND (
          public.current_user_role() = 'manager'
          OR (public.current_user_role() = 'inventory_officer' AND ia.warehouse_id = public.current_warehouse_id())
        )
    )
  );

DROP POLICY IF EXISTS branch_officers_manage_audit_items ON public.audit_items;
CREATE POLICY branch_officers_manage_audit_items ON public.audit_items
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.inventory_audits ia
      WHERE ia.id = audit_items.audit_id
        AND public.current_user_role() = 'inventory_officer'
        AND ia.warehouse_id = public.current_warehouse_id()
    )
  );

-- ============================================================================
-- FACILITY GUIDELINES POLICIES
-- ============================================================================
DROP POLICY IF EXISTS guidelines_view_scoped ON public.facility_guidelines;
CREATE POLICY guidelines_view_scoped ON public.facility_guidelines
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'manager'
    OR warehouse_id IS NULL
    OR warehouse_id = public.current_warehouse_id()
  );

DROP POLICY IF EXISTS guidelines_manage_officers_managers ON public.facility_guidelines;
CREATE POLICY guidelines_manage_officers_managers ON public.facility_guidelines
  FOR ALL TO authenticated
  USING (
    public.current_user_role() = 'manager'
    OR (
      public.current_user_role() = 'inventory_officer'
      AND (warehouse_id IS NULL OR warehouse_id = public.current_warehouse_id())
    )
  );

-- ============================================================================
-- AUDIT LOGS POLICIES (IMMUTABLE: SELECT + INSERT ONLY)
-- ============================================================================
DROP POLICY IF EXISTS audit_logs_view_oversight ON public.audit_logs;
CREATE POLICY audit_logs_view_oversight ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.current_user_role() IN ('manager', 'inventory_officer'));

DROP POLICY IF EXISTS audit_logs_insert_authenticated ON public.audit_logs;
CREATE POLICY audit_logs_insert_authenticated ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid() OR actor_id IS NULL);

-- ============================================================================
-- SUPABASE STORAGE: ITEM PHOTOS BUCKET (5MB MAX, JPEG/PNG/WEBP, SIGNED URLS)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-photos',
  'item-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS item_photos_select_authenticated ON storage.objects;
CREATE POLICY item_photos_select_authenticated ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'item-photos');

DROP POLICY IF EXISTS item_photos_insert_officers ON storage.objects;
CREATE POLICY item_photos_insert_officers ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'item-photos'
    AND public.current_user_role() = 'inventory_officer'
  );
