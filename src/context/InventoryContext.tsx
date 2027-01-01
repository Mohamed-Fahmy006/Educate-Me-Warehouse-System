'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  DEMO_USERS,
  INITIAL_AUDITS,
  INITIAL_AUDIT_LOGS,
  INITIAL_GUIDELINES,
  INITIAL_ITEMS,
  INITIAL_LOANS,
  WAREHOUSES,
} from '@/lib/demo-data';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  AuditFrequency,
  AuditLog,
  FacilityGuideline,
  InventoryAudit,
  InventoryItem,
  ItemCondition,
  LoanRequest,
  UserProfile,
  Warehouse,
} from '@/types/database';

interface InventoryContextValue {
  user: UserProfile | null;
  isLoadingAuth: boolean;
  isDemoMode: boolean;
  warehouses: Warehouse[];
  selectedWarehouseId: string; // 'ALL' for manager consolidated, or warehouse UUID
  setSelectedWarehouseId: (id: string) => void;
  items: InventoryItem[];
  loans: LoanRequest[];
  audits: InventoryAudit[];
  guidelines: FacilityGuideline[];
  auditLogs: AuditLog[];
  loginDemo: (email: string) => void;
  loginWithSupabase: (email: string, password: string) => Promise<{ error: string | null }>;
  logout: () => Promise<void>;
  // Officer catalog actions
  createItem: (item: Omit<InventoryItem, 'id' | 'created_at' | 'updated_at' | 'is_archived'>) => void;
  updateItem: (id: string, patch: Partial<InventoryItem>) => void;
  archiveItem: (id: string) => void;
  // Loan actions
  submitLoanRequest: (input: {
    borrower_name: string;
    project_name: string;
    project_manager: string;
    loan_duration_days: number;
    requested_date: string;
    notes?: string | null;
    sop_acknowledged: boolean;
    items: { item_id: string; quantity_requested: number }[];
  }) => { ok: boolean; error?: string };
  approveLoanRequest: (loanId: string) => { ok: boolean; error?: string };
  rejectLoanRequest: (loanId: string, reason: string) => { ok: boolean; error?: string };
  processLoanReturn: (
    loanId: string,
    inspections: {
      loan_request_item_id: string;
      return_condition: ItemCondition;
      is_reusable_on_return: boolean;
    }[],
    notes?: string | null
  ) => { ok: boolean; error?: string };
  // Audit actions
  createAuditSession: (input: {
    audit_period: string;
    frequency: AuditFrequency;
    summary_notes?: string | null;
    counts: {
      item_id: string;
      physical_quantity: number;
      recorded_condition: ItemCondition;
      action_required?: string | null;
    }[];
  }) => { ok: boolean; escalations: string[] };
  signOffAudit: (auditId: string) => void;
  // Guidelines actions
  createGuideline: (input: Omit<FacilityGuideline, 'id' | 'updated_by' | 'updated_at'>) => void;
}

const InventoryContext = createContext<InventoryContextValue | null>(null);

const SESSION_USER_KEY = 'educate_me_demo_user_id';

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('ALL');

  const [items, setItems] = useState<InventoryItem[]>(INITIAL_ITEMS);
  const [loans, setLoans] = useState<LoanRequest[]>(INITIAL_LOANS);
  const [audits, setAudits] = useState<InventoryAudit[]>(INITIAL_AUDITS);
  const [guidelines, setGuidelines] = useState<FacilityGuideline[]>(INITIAL_GUIDELINES);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);

  const supabaseEnabled = isSupabaseConfigured();

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      if (supabaseEnabled) {
        try {
          const supabase = createClient();
          const { data } = await supabase.auth.getUser();
          if (data.user && mounted) {
            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', data.user.id)
              .single();
            if (profile) {
              setUser(profile as UserProfile);
              if (profile.role !== 'manager' && profile.warehouse_id) {
                setSelectedWarehouseId(profile.warehouse_id);
              }
            }
          }
        } catch {
          // Fall back to unauthenticated state
        }
      } else {
        const savedId = typeof window !== 'undefined' ? sessionStorage.getItem(SESSION_USER_KEY) : null;
        if (savedId && mounted) {
          const found = DEMO_USERS.find((u) => u.id === savedId) ?? null;
          setUser(found);
          if (found && found.role !== 'manager' && found.warehouse_id) {
            setSelectedWarehouseId(found.warehouse_id);
          }
        }
      }
      if (mounted) setIsLoadingAuth(false);
    }

    initAuth();
    return () => {
      mounted = false;
    };
  }, [supabaseEnabled]);

  const appendLog = (action: string, entity_type: string, entity_id: string, metadata: Record<string, unknown>) => {
    if (!user) return;
    const entry: AuditLog = {
      id: crypto.randomUUID(),
      actor_id: user.id,
      actor_name: user.full_name,
      action,
      entity_type,
      entity_id,
      metadata,
      created_at: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const loginDemo = (email: string) => {
    const found = DEMO_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found) return;
    setUser(found);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(SESSION_USER_KEY, found.id);
    }
    if (found.role === 'manager') {
      setSelectedWarehouseId('ALL');
    } else if (found.warehouse_id) {
      setSelectedWarehouseId(found.warehouse_id);
    }
  };

  const loginWithSupabase = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!supabaseEnabled) {
      loginDemo(email);
      return { error: null };
    }
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    if (data.user) {
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profileError || !profile) {
        return { error: 'User profile not found in public.users.' };
      }
      setUser(profile as UserProfile);
      setSelectedWarehouseId(profile.role === 'manager' ? 'ALL' : (profile.warehouse_id ?? 'ALL'));
    }
    return { error: null };
  };

  const logout = async () => {
    if (supabaseEnabled) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(SESSION_USER_KEY);
    }
    setUser(null);
  };

  // Enforce branch isolation for non-managers
  const effectiveWarehouseId = useMemo(() => {
    if (!user) return 'ALL';
    if (user.role === 'manager') return selectedWarehouseId;
    return user.warehouse_id ?? 'ALL';
  }, [user, selectedWarehouseId]);

  const scopedItems = useMemo(() => {
    const active = items.filter((i) => !i.is_archived);
    if (effectiveWarehouseId === 'ALL') return active;
    return active.filter((i) => i.warehouse_id === effectiveWarehouseId);
  }, [items, effectiveWarehouseId]);

  const scopedLoans = useMemo(() => {
    if (!user) return [];
    let filtered = loans;
    if (effectiveWarehouseId !== 'ALL') {
      filtered = filtered.filter((l) => l.warehouse_id === effectiveWarehouseId);
    }
    if (user.role === 'staff') {
      filtered = filtered.filter((l) => l.borrower_id === user.id);
    }
    return filtered;
  }, [loans, effectiveWarehouseId, user]);

  const scopedAudits = useMemo(() => {
    if (effectiveWarehouseId === 'ALL') return audits;
    return audits.filter((a) => a.warehouse_id === effectiveWarehouseId);
  }, [audits, effectiveWarehouseId]);

  const scopedGuidelines = useMemo(() => {
    if (effectiveWarehouseId === 'ALL') return guidelines;
    return guidelines.filter((g) => g.warehouse_id === null || g.warehouse_id === effectiveWarehouseId);
  }, [guidelines, effectiveWarehouseId]);

  const createItem: InventoryContextValue['createItem'] = (input) => {
    if (!user || user.role !== 'inventory_officer') return;
    const now = new Date().toISOString();
    const newItem: InventoryItem = {
      ...input,
      id: crypto.randomUUID(),
      is_archived: false,
      created_at: now,
      updated_at: now,
    };
    setItems((prev) => [newItem, ...prev]);
    appendLog('ITEMS_CREATED', 'items', newItem.id, { name: newItem.name, qty: newItem.quantity_total });
  };

  const updateItem: InventoryContextValue['updateItem'] = (id, patch) => {
    if (!user || user.role !== 'inventory_officer') return;
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...patch, updated_at: new Date().toISOString() } : item
      )
    );
    appendLog('ITEMS_UPDATED', 'items', id, { patch });
  };

  const archiveItem: InventoryContextValue['archiveItem'] = (id) => {
    if (!user || user.role !== 'inventory_officer') return;
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_archived: true, updated_at: new Date().toISOString() } : item
      )
    );
    appendLog('ITEMS_ARCHIVED', 'items', id, {});
  };

  const submitLoanRequest: InventoryContextValue['submitLoanRequest'] = (input) => {
    if (!user || !user.warehouse_id) {
      return { ok: false, error: 'Only branch-assigned Staff or Officers can submit loan requests.' };
    }
    if (!input.sop_acknowledged) {
      return { ok: false, error: 'Mandatory SOP acknowledgment is required.' };
    }

    for (const line of input.items) {
      const target = items.find((i) => i.id === line.item_id && i.warehouse_id === user.warehouse_id);
      if (!target) {
        return { ok: false, error: 'Selected item not found in your assigned branch.' };
      }
      if (line.quantity_requested > target.quantity_available) {
        return {
          ok: false,
          error: `Requested ${line.quantity_requested}x ${target.name}, but only ${target.quantity_available} available.`,
        };
      }
    }

    const reqDate = new Date(input.requested_date);
    const expDate = new Date(reqDate);
    expDate.setDate(expDate.getDate() + input.loan_duration_days);

    const loanId = crypto.randomUUID();
    const newLoan: LoanRequest = {
      id: loanId,
      warehouse_id: user.warehouse_id,
      borrower_id: user.id,
      borrower_name: input.borrower_name,
      project_name: input.project_name,
      project_manager: input.project_manager,
      loan_duration_days: input.loan_duration_days,
      requested_date: input.requested_date,
      expected_return_date: expDate.toISOString().split('T')[0],
      actual_return_date: null,
      status: 'pending',
      approved_by: null,
      rejection_reason: null,
      notes: input.notes ?? null,
      sop_acknowledged: true,
      created_at: new Date().toISOString(),
      items: input.items.map((line) => ({
        id: crypto.randomUUID(),
        loan_request_id: loanId,
        item_id: line.item_id,
        quantity_requested: line.quantity_requested,
        quantity_issued: 0,
        return_condition: null,
        is_reusable_on_return: null,
      })),
    };

    setLoans((prev) => [newLoan, ...prev]);
    appendLog('LOAN_REQUEST_SUBMITTED', 'loan_requests', loanId, {
      project: input.project_name,
      lines: input.items.length,
    });
    return { ok: true };
  };

  const approveLoanRequest: InventoryContextValue['approveLoanRequest'] = (loanId) => {
    if (!user || user.role !== 'inventory_officer') {
      return { ok: false, error: 'Only Inventory Officers can approve loan requests.' };
    }
    const target = loans.find((l) => l.id === loanId && l.warehouse_id === user.warehouse_id);
    if (!target || target.status !== 'pending') {
      return { ok: false, error: 'Pending loan request not found in your branch.' };
    }

    for (const line of target.items) {
      const inv = items.find((i) => i.id === line.item_id);
      if (!inv || inv.quantity_available < line.quantity_requested) {
        return { ok: false, error: `Insufficient available stock for ${inv?.name ?? 'item'}.` };
      }
    }

    setItems((prev) =>
      prev.map((inv) => {
        const line = target.items.find((l) => l.item_id === inv.id);
        if (!line) return inv;
        return {
          ...inv,
          quantity_available: inv.quantity_available - line.quantity_requested,
          updated_at: new Date().toISOString(),
        };
      })
    );

    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? {
              ...l,
              status: 'approved',
              approved_by: user.id,
              items: l.items.map((li) => ({ ...li, quantity_issued: li.quantity_requested })),
            }
          : l
      )
    );

    appendLog('LOAN_APPROVED', 'loan_requests', loanId, {
      borrower: target.borrower_name,
      project: target.project_name,
    });
    return { ok: true };
  };

  const rejectLoanRequest: InventoryContextValue['rejectLoanRequest'] = (loanId, reason) => {
    if (!user || user.role !== 'inventory_officer') {
      return { ok: false, error: 'Only Inventory Officers can reject loan requests.' };
    }
    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId && l.warehouse_id === user.warehouse_id
          ? { ...l, status: 'rejected', approved_by: user.id, rejection_reason: reason }
          : l
      )
    );
    appendLog('LOAN_REJECTED', 'loan_requests', loanId, { reason });
    return { ok: true };
  };

  const processLoanReturn: InventoryContextValue['processLoanReturn'] = (loanId, inspections, notes) => {
    if (!user || user.role !== 'inventory_officer') {
      return { ok: false, error: 'Only Inventory Officers can process return intake inspections.' };
    }
    const target = loans.find((l) => l.id === loanId && l.warehouse_id === user.warehouse_id);
    if (!target || (target.status !== 'approved' && target.status !== 'overdue')) {
      return { ok: false, error: 'Active/overdue loan not found in your branch.' };
    }

    // Restore available quantity for reusable non-damaged items; log damaged to Zone Q
    setItems((prev) =>
      prev.map((inv) => {
        const line = target.items.find((li) => li.item_id === inv.id);
        if (!line) return inv;
        const insp = inspections.find((x) => x.loan_request_item_id === line.id);
        if (!insp) return inv;
        const restoreQty =
          insp.is_reusable_on_return && insp.return_condition !== 'damaged'
            ? line.quantity_issued
            : 0;
        const nextCondition = insp.return_condition === 'damaged' ? 'damaged' : inv.condition;
        return {
          ...inv,
          quantity_available: Math.min(inv.quantity_total, inv.quantity_available + restoreQty),
          condition: nextCondition,
          updated_at: new Date().toISOString(),
        };
      })
    );

    setLoans((prev) =>
      prev.map((l) =>
        l.id === loanId
          ? {
              ...l,
              status: 'returned',
              actual_return_date: new Date().toISOString().split('T')[0],
              notes: notes ? `${l.notes ? l.notes + ' | ' : ''}Return: ${notes}` : l.notes,
              items: l.items.map((li) => {
                const insp = inspections.find((x) => x.loan_request_item_id === li.id);
                return insp
                  ? {
                      ...li,
                      return_condition: insp.return_condition,
                      is_reusable_on_return: insp.is_reusable_on_return,
                    }
                  : li;
              }),
            }
          : l
      )
    );

    appendLog('LOAN_RETURN_INSPECTED', 'loan_requests', loanId, {
      inspections,
      notes,
    });
    return { ok: true };
  };

  const createAuditSession: InventoryContextValue['createAuditSession'] = (input) => {
    if (!user || user.role !== 'inventory_officer' || !user.warehouse_id) {
      return { ok: false, escalations: [] };
    }
    const auditId = crypto.randomUUID();
    const escalations: string[] = [];

    const auditItems = input.counts.map((c) => {
      const inv = items.find((i) => i.id === c.item_id)!;
      const discrepancy = c.physical_quantity - inv.quantity_total;
      if (inv.category === 'durable_asset' && discrepancy < 0) {
        escalations.push(`Missing durable asset: ${inv.name} (${discrepancy} units)`);
      } else if (inv.category === 'consumable' && inv.quantity_total > 0) {
        const pct = Math.abs(discrepancy) / inv.quantity_total;
        if (pct > 0.02) {
          escalations.push(
            `Consumable variance >2%: ${inv.name} (${(pct * 100).toFixed(1)}% variance)`
          );
        }
      }
      return {
        id: crypto.randomUUID(),
        audit_id: auditId,
        item_id: c.item_id,
        system_quantity: inv.quantity_total,
        physical_quantity: c.physical_quantity,
        discrepancy,
        recorded_condition: c.recorded_condition,
        action_required: c.action_required ?? null,
      };
    });

    const newAudit: InventoryAudit = {
      id: auditId,
      warehouse_id: user.warehouse_id,
      audit_period: input.audit_period,
      frequency: input.frequency,
      conducted_by: user.id,
      audit_date: new Date().toISOString().split('T')[0],
      status: 'completed',
      signed_off_by: null,
      signed_off_at: null,
      summary_notes: input.summary_notes ?? null,
      items: auditItems,
    };

    setAudits((prev) => [newAudit, ...prev]);
    appendLog('AUDIT_COMPLETED', 'inventory_audits', auditId, {
      period: input.audit_period,
      escalations,
    });

    return { ok: true, escalations };
  };

  const signOffAudit: InventoryContextValue['signOffAudit'] = (auditId) => {
    if (!user || user.role !== 'manager') return;
    setAudits((prev) =>
      prev.map((a) =>
        a.id === auditId
          ? { ...a, signed_off_by: user.id, signed_off_at: new Date().toISOString() }
          : a
      )
    );
    appendLog('AUDIT_SIGNED_OFF', 'inventory_audits', auditId, { manager: user.full_name });
  };

  const createGuideline: InventoryContextValue['createGuideline'] = (input) => {
    if (!user || (user.role !== 'manager' && user.role !== 'inventory_officer')) return;
    const newGuideline: FacilityGuideline = {
      ...input,
      id: crypto.randomUUID(),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    };
    setGuidelines((prev) => [newGuideline, ...prev]);
    appendLog('GUIDELINE_CREATED', 'facility_guidelines', newGuideline.id, {
      title: newGuideline.title,
      scope: newGuideline.scope,
    });
  };

  return (
    <QueryClientProvider client={queryClient}>
      <InventoryContext.Provider
        value={{
          user,
          isLoadingAuth,
          isDemoMode: !supabaseEnabled,
          warehouses: WAREHOUSES,
          selectedWarehouseId: effectiveWarehouseId,
          setSelectedWarehouseId,
          items: scopedItems,
          loans: scopedLoans,
          audits: scopedAudits,
          guidelines: scopedGuidelines,
          auditLogs,
          loginDemo,
          loginWithSupabase,
          logout,
          createItem,
          updateItem,
          archiveItem,
          submitLoanRequest,
          approveLoanRequest,
          rejectLoanRequest,
          processLoanReturn,
          createAuditSession,
          signOffAudit,
          createGuideline,
        }}
      >
        {children}
      </InventoryContext.Provider>
    </QueryClientProvider>
  );
}

export function useInventory() {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory must be used within InventoryProvider');
  return ctx;
}
