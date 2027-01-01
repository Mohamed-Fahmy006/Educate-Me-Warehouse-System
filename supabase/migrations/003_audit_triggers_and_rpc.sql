-- Educate Me Foundation — Programs Inventory Management System
-- Migration 003: Immutable Audit Triggers & Atomic Operational RPCs

-- ============================================================================
-- IMMUTABLE AUDIT LOGGING TRIGGER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.log_table_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_actor UUID;
  v_action TEXT;
  v_entity_id UUID;
  v_metadata JSONB;
BEGIN
  v_actor := auth.uid();

  IF TG_OP = 'INSERT' THEN
    v_action := UPPER(TG_TABLE_NAME) || '_CREATED';
    v_entity_id := NEW.id;
    v_metadata := jsonb_build_object('new', to_jsonb(NEW));
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := UPPER(TG_TABLE_NAME) || '_UPDATED';
    v_entity_id := NEW.id;
    v_metadata := jsonb_build_object('old', to_jsonb(OLD), 'new', to_jsonb(NEW));
  ELSIF TG_OP = 'DELETE' THEN
    v_action := UPPER(TG_TABLE_NAME) || '_DELETED';
    v_entity_id := OLD.id;
    v_metadata := jsonb_build_object('old', to_jsonb(OLD));
  END IF;

  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  VALUES (v_actor, v_action, TG_TABLE_NAME, v_entity_id, v_metadata);

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_audit_items ON public.items;
CREATE TRIGGER trg_audit_items
  AFTER INSERT OR UPDATE OR DELETE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.log_table_changes();

DROP TRIGGER IF EXISTS trg_audit_loan_requests ON public.loan_requests;
CREATE TRIGGER trg_audit_loan_requests
  AFTER INSERT OR UPDATE ON public.loan_requests
  FOR EACH ROW EXECUTE FUNCTION public.log_table_changes();

DROP TRIGGER IF EXISTS trg_audit_inventory_audits ON public.inventory_audits;
CREATE TRIGGER trg_audit_inventory_audits
  AFTER INSERT OR UPDATE ON public.inventory_audits
  FOR EACH ROW EXECUTE FUNCTION public.log_table_changes();

DROP TRIGGER IF EXISTS trg_audit_guidelines ON public.facility_guidelines;
CREATE TRIGGER trg_audit_guidelines
  AFTER INSERT OR UPDATE OR DELETE ON public.facility_guidelines
  FOR EACH ROW EXECUTE FUNCTION public.log_table_changes();

-- ============================================================================
-- ATOMIC LOAN APPROVAL RPC (Prevents negative stock balances)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.approve_loan_request(p_loan_id UUID)
RETURNS VOID AS $$
DECLARE
  v_loan RECORD;
  v_line RECORD;
BEGIN
  IF public.current_user_role() <> 'inventory_officer' THEN
    RAISE EXCEPTION 'Only Inventory Officers can approve loan requests';
  END IF;

  SELECT * INTO v_loan
  FROM public.loan_requests
  WHERE id = p_loan_id AND warehouse_id = public.current_warehouse_id()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Loan request not found in your assigned warehouse';
  END IF;

  IF v_loan.status <> 'pending' THEN
    RAISE EXCEPTION 'Loan request is not pending';
  END IF;

  FOR v_line IN
    SELECT * FROM public.loan_request_items WHERE loan_request_id = p_loan_id
  LOOP
    UPDATE public.items
    SET quantity_available = quantity_available - v_line.quantity_requested
    WHERE id = v_line.item_id
      AND warehouse_id = v_loan.warehouse_id
      AND quantity_available >= v_line.quantity_requested;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient available stock for item %', v_line.item_id;
    END IF;

    UPDATE public.loan_request_items
    SET quantity_issued = v_line.quantity_requested
    WHERE id = v_line.id;
  END LOOP;

  UPDATE public.loan_requests
  SET status = 'approved',
      approved_by = auth.uid()
  WHERE id = p_loan_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
