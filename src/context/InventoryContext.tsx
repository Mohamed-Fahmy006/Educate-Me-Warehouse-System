'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  INITIAL_AUDITS,
  INITIAL_AUDIT_LOGS,
  INITIAL_GUIDELINES,
  INITIAL_ITEMS,
  INITIAL_LOANS,
  WAREHOUSES,
} from '@/lib/demo-data';
import { BASELINE_ACCOUNTS, hashPassword, type StoredAccount } from '@/lib/auth-store';
import { TRANSLATIONS, type Lang } from '@/lib/i18n';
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
  UserRole,
  Warehouse,
} from '@/types/database';

interface InventoryContextValue {
  user: UserProfile | null;
  isLoadingAuth: boolean;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (typeof TRANSLATIONS)[Lang];
  warehouses: Warehouse[];
  employees: UserProfile[];
  selectedWarehouseId: string; // 'ALL' for manager consolidated, or warehouse UUID
  setSelectedWarehouseId: (id: string) => void;
  items: InventoryItem[];
  loans: LoanRequest[];
  audits: InventoryAudit[];
  guidelines: FacilityGuideline[];
  auditLogs: AuditLog[];
  loginWithSupabase: (email: string, password: string) => Promise<{ error: string | null }>;
  registerEmployee: (input: {
    full_name: string;
    email: string;
    role: UserRole;
    warehouse_id: string | null;
    department: string;
  }) => { ok: boolean; error?: string };
  updateEmployee: (
    id: string,
    patch: Partial<Pick<UserProfile, 'role' | 'warehouse_id' | 'is_active'>>
  ) => void;
  lookupPendingEmployee: (email: string) => UserProfile | null;
  setEmployeePassword: (email: string, password: string) => Promise<{ error: string | null }>;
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

const ACCOUNTS_STORAGE_KEY = 'educate_me_accounts_v1';
const SESSION_UID_KEY = 'educate_me_session_uid';
const LANG_STORAGE_KEY = 'educate_me_lang';
const USER_PROFILE_COLUMNS =
  'id, full_name, email, role, department, warehouse_id, is_active, created_at';

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [lang, setLangState] = useState<Lang>('en');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('ALL');
  const [accounts, setAccounts] = useState<StoredAccount[]>(BASELINE_ACCOUNTS);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    }
  };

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
            const { data: profile, error: profileError } = await supabase
              .from('users')
              .select(USER_PROFILE_COLUMNS)
              .eq('id', data.user.id)
              .maybeSingle();
            if (profileError) {
              console.error('[Supabase public.users initAuth error]', {
                code: profileError.code,
                message: profileError.message,
                details: profileError.details,
                hint: profileError.hint,
                userId: data.user.id,
              });
            }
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
      } else if (typeof window !== 'undefined') {
        let currentAccounts = BASELINE_ACCOUNTS;
        try {
          const rawAccounts = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
          if (rawAccounts) {
            const parsed = JSON.parse(rawAccounts) as StoredAccount[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              currentAccounts = parsed;
              if (mounted) setAccounts(parsed);
            }
          }
        } catch {
          // Keep baseline accounts
        }
        const savedUid = sessionStorage.getItem(SESSION_UID_KEY);
        if (savedUid && mounted) {
          const found = currentAccounts.find((a) => a.profile.id === savedUid && a.profile.is_active);
          if (found) {
            setUser(found.profile);
            setSelectedWarehouseId(
              found.profile.role === 'manager' ? 'ALL' : (found.profile.warehouse_id ?? 'ALL')
            );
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

  const persistAccounts = (next: StoredAccount[]) => {
    setAccounts(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(next));
    }
  };

  const loginWithSupabase = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!supabaseEnabled) {
      const normalized = email.trim().toLowerCase();
      const found = accounts.find((a) => a.profile.email.toLowerCase() === normalized);
      if (!found) {
        return { error: 'Account not found. Ask your Manager to register your email.' };
      }
      if (!found.profile.is_active) {
        return { error: 'This account has been deactivated by your Manager.' };
      }
      if (!found.passwordHash) {
        return {
          error: 'Password not set yet. Use "First-time employee? Set your password" below.',
        };
      }
      const enteredHash = await hashPassword(password);
      if (enteredHash !== found.passwordHash) {
        return { error: 'Invalid email or password.' };
      }
      setUser(found.profile);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(SESSION_UID_KEY, found.profile.id);
      }
      setSelectedWarehouseId(
        found.profile.role === 'manager' ? 'ALL' : (found.profile.warehouse_id ?? 'ALL')
      );
      return { error: null };
    }
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    if (data.user) {
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select(USER_PROFILE_COLUMNS)
        .eq('id', data.user.id)
        .maybeSingle();
      if (profileError) {
        console.error('[Supabase public.users login error]', {
          code: profileError.code,
          message: profileError.message,
          details: profileError.details,
          hint: profileError.hint,
          userId: data.user.id,
        });
        return {
          error: `Profile query failed (${profileError.code ?? 'UNKNOWN'}): ${profileError.message}${
            profileError.hint ? ` — ${profileError.hint}` : ''
          }`,
        };
      }
      if (!profile) {
        console.error('[Supabase public.users login error] No matching row returned', {
          userId: data.user.id,
          email: data.user.email,
        });
        return {
          error: `No row returned in public.users for auth user id ${data.user.id}. Check RLS policies or row existence.`,
        };
      }
      setUser(profile as UserProfile);
      setSelectedWarehouseId(profile.role === 'manager' ? 'ALL' : (profile.warehouse_id ?? 'ALL'));
    }
    return { error: null };
  };

  const registerEmployee: InventoryContextValue['registerEmployee'] = (input) => {
    if (!user || user.role !== 'manager') {
      return { ok: false, error: 'Only the Programs Manager can register employees.' };
    }
    const normalized = input.email.trim().toLowerCase();
    if (accounts.some((a) => a.profile.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'An employee with this email is already registered.' };
    }
    const newProfile: UserProfile = {
      id: crypto.randomUUID(),
      full_name: input.full_name.trim(),
      email: input.email.trim(),
      role: input.role,
      department: input.department.trim() || 'Programs',
      warehouse_id: input.role === 'manager' ? null : input.warehouse_id,
      is_active: true,
      password_set: false,
      created_at: new Date().toISOString(),
    };
    persistAccounts([{ profile: newProfile, passwordHash: null }, ...accounts]);
    appendLog('EMPLOYEE_REGISTERED', 'users', newProfile.id, {
      email: newProfile.email,
      role: newProfile.role,
      warehouse_id: newProfile.warehouse_id,
    });
    return { ok: true };
  };

  const updateEmployee: InventoryContextValue['updateEmployee'] = (id, patch) => {
    if (!user || user.role !== 'manager') return;
    const next = accounts.map((a) =>
      a.profile.id === id
        ? {
            ...a,
            profile: {
              ...a.profile,
              ...patch,
              warehouse_id:
                (patch.role ?? a.profile.role) === 'manager'
                  ? null
                  : (patch.warehouse_id ?? a.profile.warehouse_id),
            },
          }
        : a
    );
    persistAccounts(next);
    appendLog('EMPLOYEE_UPDATED', 'users', id, patch);
  };

  const lookupPendingEmployee = (email: string): UserProfile | null => {
    const normalized = email.trim().toLowerCase();
    const found = accounts.find((a) => a.profile.email.toLowerCase() === normalized);
    if (!found || !found.profile.is_active) return null;
    return found.profile;
  };

  const setEmployeePassword = async (
    email: string,
    password: string
  ): Promise<{ error: string | null }> => {
    const normalized = email.trim().toLowerCase();
    const found = accounts.find((a) => a.profile.email.toLowerCase() === normalized);
    if (!found) {
      return { error: 'Email not found. Your Manager must register your email first.' };
    }
    if (!found.profile.is_active) {
      return { error: 'This account is deactivated. Contact your Manager.' };
    }
    if (found.passwordHash) {
      return { error: 'Password is already set for this account. Please sign in normally.' };
    }
    const newHash = await hashPassword(password);
    const updatedProfile: UserProfile = { ...found.profile, password_set: true };
    const next = accounts.map((a) =>
      a.profile.id === found.profile.id
        ? { profile: updatedProfile, passwordHash: newHash }
        : a
    );
    persistAccounts(next);
    setUser(updatedProfile);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(SESSION_UID_KEY, updatedProfile.id);
    }
    setSelectedWarehouseId(
      updatedProfile.role === 'manager' ? 'ALL' : (updatedProfile.warehouse_id ?? 'ALL')
    );
    return { error: null };
  };

  const logout = async () => {
    if (supabaseEnabled) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(SESSION_UID_KEY);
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
          lang,
          setLang,
          t: TRANSLATIONS[lang],
          warehouses: WAREHOUSES,
          employees: accounts.map((a) => a.profile),
          selectedWarehouseId: effectiveWarehouseId,
          setSelectedWarehouseId,
          items: scopedItems,
          loans: scopedLoans,
          audits: scopedAudits,
          guidelines: scopedGuidelines,
          auditLogs,
          loginWithSupabase,
          registerEmployee,
          updateEmployee,
          lookupPendingEmployee,
          setEmployeePassword,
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
