'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardCheck,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import {
  loanRejectionSchema,
  loanRequestSchema,
  returnInspectionSchema,
} from '@/lib/validation/schemas';
import type { ItemCondition, LoanRequest } from '@/types/database';

export default function LoansPage() {
  const {
    user,
    items,
    loans,
    warehouses,
    submitLoanRequest,
    approveLoanRequest,
    rejectLoanRequest,
    processLoanReturn,
  } = useInventory();

  const whMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w])), [warehouses]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // Loan request form state
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [borrowerName, setBorrowerName] = useState(user?.full_name.split(' (')[0] ?? '');
  const [projectName, setProjectName] = useState('');
  const [projectManager, setProjectManager] = useState('');
  const [durationDays, setDurationDays] = useState(5);
  const [requestedDate, setRequestedDate] = useState('2027-01-03');
  const [notes, setNotes] = useState('');
  const [sopAcknowledged, setSopAcknowledged] = useState(false);
  const [lineItems, setLineItems] = useState<{ item_id: string; quantity_requested: number }[]>([
    { item_id: '', quantity_requested: 1 },
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState<LoanRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  // Return inspection modal state
  const [returnTarget, setReturnTarget] = useState<LoanRequest | null>(null);
  const [returnNotes, setReturnNotes] = useState('');
  const [inspections, setInspections] = useState<
    Record<string, { return_condition: ItemCondition; is_reusable_on_return: boolean }>
  >({});

  if (!user) return <LoginView />;

  const isOfficer = user.role === 'inventory_officer';
  const canRequest = user.role === 'staff' || user.role === 'inventory_officer';

  const branchItems = items.filter(
    (i) => i.quantity_available > 0 && (!user.warehouse_id || i.warehouse_id === user.warehouse_id)
  );

  const handleSubmitLoan = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = loanRequestSchema.safeParse({
      borrower_name: borrowerName || user.full_name,
      project_name: projectName,
      project_manager: projectManager,
      loan_duration_days: durationDays,
      requested_date: requestedDate,
      notes,
      sop_acknowledged: sopAcknowledged,
      items: lineItems.filter((l) => l.item_id),
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Please check all required fields.');
      return;
    }

    const res = submitLoanRequest(parsed.data);
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to submit loan request.');
      return;
    }

    setShowRequestForm(false);
    setProjectName('');
    setProjectManager('');
    setNotes('');
    setSopAcknowledged(false);
    setLineItems([{ item_id: '', quantity_requested: 1 }]);
  };

  const openReturnModal = (loan: LoanRequest) => {
    const initial: Record<
      string,
      { return_condition: ItemCondition; is_reusable_on_return: boolean }
    > = {};
    loan.items.forEach((li) => {
      initial[li.id] = { return_condition: 'used_good', is_reusable_on_return: true };
    });
    setInspections(initial);
    setReturnNotes('');
    setActionError(null);
    setReturnTarget(loan);
  };

  const handleConfirmReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    const payload = {
      items: returnTarget.items.map((li) => ({
        loan_request_item_id: li.id,
        return_condition: inspections[li.id]?.return_condition ?? 'used_good',
        is_reusable_on_return: inspections[li.id]?.is_reusable_on_return ?? true,
      })),
      notes: returnNotes,
    };
    const parsed = returnInspectionSchema.safeParse(payload);
    if (!parsed.success) {
      setActionError(parsed.error.issues[0]?.message ?? 'Invalid inspection data.');
      return;
    }
    const res = processLoanReturn(returnTarget.id, parsed.data.items, parsed.data.notes);
    if (!res.ok) {
      setActionError(res.error ?? 'Failed to process return.');
      return;
    }
    setReturnTarget(null);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const parsed = loanRejectionSchema.safeParse({ rejection_reason: rejectionReason });
    if (!parsed.success) {
      setActionError(parsed.error.issues[0]?.message ?? 'Provide a rejection reason.');
      return;
    }
    const res = rejectLoanRequest(rejectTarget.id, parsed.data.rejection_reason);
    if (!res.ok) {
      setActionError(res.error ?? 'Failed to reject request.');
      return;
    }
    setRejectTarget(null);
    setRejectionReason('');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Loan Requests & Intake Returns</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              24-hour advance reservation, SOP acknowledgment, officer approval, and return
              inspection.
            </p>
          </div>
          {canRequest && (
            <button
              type="button"
              onClick={() => setShowRequestForm((v) => !v)}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-xs px-4 py-2.5 hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showRequestForm ? 'Close Request Form' : 'New Loan Request'}</span>
            </button>
          )}
        </div>

        {/* Staff / Officer Loan Request Form */}
        {showRequestForm && canRequest && (
          <form
            onSubmit={handleSubmitLoan}
            className="bg-[#344861] rounded-2xl p-6 border border-[#48F5C4]/40 space-y-5"
          >
            <h2 className="text-base font-bold text-white">Submit Custody & Usage Request</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-slate-200 mb-1">Borrower Name</label>
                <input
                  required
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-200 mb-1">Project / Workshop</label>
                <input
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g., Aswan STEM Bootcamp"
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-200 mb-1">
                  Supervising Project Manager
                </label>
                <input
                  required
                  value={projectManager}
                  onChange={(e) => setProjectManager(e.target.value)}
                  placeholder="Lead PM authorizing activity"
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-200 mb-1">Requested Checkout Date</label>
                <input
                  type="date"
                  required
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-200 mb-1">Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-200 mb-1">Logistical Notes</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional field context"
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            {/* Line Items + Contextual In-Line Warnings */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-200">Requested Items</label>
                <button
                  type="button"
                  onClick={() =>
                    setLineItems((prev) => [...prev, { item_id: '', quantity_requested: 1 }])
                  }
                  className="text-xs font-semibold text-[#48F5C4] hover:underline cursor-pointer"
                >
                  + Add Line Item
                </button>
              </div>

              {lineItems.map((line, idx) => {
                const selectedInv = itemMap.get(line.item_id);
                const warningTags =
                  selectedInv?.physical_properties.filter((t) =>
                    ['fragile', 'heavy', 'temperature_sensitive'].includes(t)
                  ) ?? [];

                return (
                  <div key={idx} className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={line.item_id}
                        onChange={(e) =>
                          setLineItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, item_id: e.target.value } : row
                            )
                          )
                        }
                        className="touch-target flex-1 rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                      >
                        <option value="">Select branch item...</option>
                        {branchItems.map((bi) => (
                          <option key={bi.id} value={bi.id}>
                            {bi.name} ({bi.quantity_available} avail · {bi.storage_location})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={selectedInv?.quantity_available ?? 999}
                        value={line.quantity_requested}
                        onChange={(e) =>
                          setLineItems((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, quantity_requested: Number(e.target.value) }
                                : row
                            )
                          )
                        }
                        className="touch-target w-28 rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                      />
                      {lineItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setLineItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove item row"
                          className="touch-target px-3 rounded-lg bg-[#101828] text-red-300 hover:text-red-200 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Contextual In-Line Warning Banner */}
                    {warningTags.length > 0 && (
                      <div
                        role="status"
                        className="rounded-lg bg-amber-950/70 border border-amber-400/60 px-3.5 py-2.5 text-xs text-amber-100 flex items-start gap-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold uppercase">
                            Handling Warning ({warningTags.join(', ').replaceAll('_', ' ')}):
                          </span>{' '}
                          {selectedInv?.item_guidelines ??
                            'Apply shock protection / EVA foam casing and follow Tier 1-2 heavy load SOP.'}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mandatory SOP Acknowledgment Toggle */}
            <label className="touch-target flex items-start gap-3 rounded-xl bg-[#101828] border border-slate-600 p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={sopAcknowledged}
                onChange={(e) => setSopAcknowledged(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[#48F5C4] rounded"
              />
              <span className="text-xs text-slate-200 leading-relaxed">
                <strong className="text-[#48F5C4]">Mandatory Policy Acknowledgment:</strong> I
                confirm compliance with Educate Me warehouse handling, shock-protection, cable
                pairing, joint physical inspection, and 4-hour defect reporting SOPs.
              </span>
            </label>

            {formError && (
              <div className="rounded-lg bg-red-950/60 border border-red-400/50 p-3 text-xs text-red-200">
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="touch-target px-5 py-2.5 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
              >
                Submit Loan Request
              </button>
            </div>
          </form>
        )}

        {actionError && (
          <div className="rounded-lg bg-red-950/60 border border-red-400/50 p-3 text-xs text-red-200">
            {actionError}
          </div>
        )}

        {/* Loans Queue / List */}
        <div className="space-y-3">
          {loans.map((loan) => {
            const wh = whMap.get(loan.warehouse_id);
            const statusColor =
              loan.status === 'overdue'
                ? 'bg-red-950/70 text-red-200 border-red-500/50'
                : loan.status === 'pending'
                ? 'bg-amber-950/60 text-amber-200 border-amber-500/40'
                : loan.status === 'approved'
                ? 'bg-sky-950/60 text-sky-200 border-sky-500/40'
                : loan.status === 'returned'
                ? 'bg-emerald-950/60 text-[#48F5C4] border-[#48F5C4]/40'
                : 'bg-slate-800 text-slate-300 border-slate-600';

            return (
              <div
                key={loan.id}
                className="bg-[#344861] rounded-xl p-5 border border-slate-600/50 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#101828] text-[#48F5C4]">
                        {wh?.code ?? 'BR'}
                      </span>
                      <h3 className="text-base font-semibold text-white">{loan.project_name}</h3>
                      <span
                        className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded border ${statusColor}`}
                      >
                        {loan.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      Borrower: <span className="text-white">{loan.borrower_name}</span> · PM:{' '}
                      {loan.project_manager} · Checkout: {loan.requested_date} → Due:{' '}
                      {loan.expected_return_date}
                    </p>
                  </div>

                  {isOfficer && (
                    <div className="flex flex-wrap gap-2">
                      {loan.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              const res = approveLoanRequest(loan.id);
                              if (!res.ok) setActionError(res.error ?? 'Error approving.');
                            }}
                            className="touch-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>Approve & Issue</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              setRejectTarget(loan);
                            }}
                            className="touch-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-semibold cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}

                      {(loan.status === 'approved' || loan.status === 'overdue') && (
                        <button
                          type="button"
                          onClick={() => openReturnModal(loan)}
                          className="touch-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Intake Return Inspection</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-[#101828] rounded-lg p-3 space-y-1.5">
                  {loan.items.map((li) => {
                    const inv = itemMap.get(li.item_id);
                    return (
                      <div
                        key={li.id}
                        className="flex flex-wrap items-center justify-between text-xs text-slate-200"
                      >
                        <span>
                          {li.quantity_requested}x{' '}
                          <span className="font-medium text-white">
                            {inv?.name ?? 'Catalog Item'}
                          </span>
                        </span>
                        {li.return_condition && (
                          <span className="text-[11px] text-slate-300">
                            Return Tag:{' '}
                            <strong
                              className={
                                li.return_condition === 'damaged'
                                  ? 'text-red-300'
                                  : li.return_condition === 'used_fair'
                                  ? 'text-amber-300'
                                  : 'text-[#48F5C4]'
                              }
                            >
                              {li.return_condition === 'damaged'
                                ? 'RED (Damaged / Quarantine)'
                                : li.return_condition === 'used_fair'
                                ? 'YELLOW (Fair / Maintenance)'
                                : 'GREEN (Certified Good)'}
                            </strong>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {loan.rejection_reason && (
                  <p className="text-xs text-red-300">
                    Rejection Reason: {loan.rejection_reason}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Reject Modal */}
        {rejectTarget && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            onClick={() => setRejectTarget(null)}
          >
            <form
              onSubmit={handleConfirmReject}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#344861] rounded-2xl max-w-md w-full p-6 border border-slate-500/50 space-y-4"
            >
              <h3 className="text-base font-bold text-white">Reject Loan Request</h3>
              <p className="text-xs text-slate-300">
                Provide an operational justification for rejecting{' '}
                <span className="text-white font-medium">{rejectTarget.project_name}</span>.
              </p>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Scheduled monthly audit freeze or insufficient stock..."
                className="w-full rounded-lg bg-[#101828] border border-slate-600 p-3 text-sm text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="touch-target px-4 py-2 rounded-lg bg-[#101828] text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="touch-target px-4 py-2 rounded-lg bg-red-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Return Inspection Modal */}
        {returnTarget && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setReturnTarget(null)}
          >
            <form
              onSubmit={handleConfirmReturn}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#344861] rounded-2xl max-w-lg w-full p-6 border border-slate-500/50 space-y-4"
            >
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-[#48F5C4]" />
                <h3 className="text-base font-bold text-white">
                  Physical Intake Return Inspection
                </h3>
              </div>

              <div className="space-y-3">
                {returnTarget.items.map((li) => {
                  const inv = itemMap.get(li.item_id);
                  const current = inspections[li.id] ?? {
                    return_condition: 'used_good' as ItemCondition,
                    is_reusable_on_return: true,
                  };
                  return (
                    <div key={li.id} className="bg-[#101828] rounded-xl p-3.5 space-y-2.5">
                      <p className="text-xs font-semibold text-white">
                        {li.quantity_issued}x {inv?.name ?? 'Item'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={current.return_condition}
                          onChange={(e) =>
                            setInspections((prev) => ({
                              ...prev,
                              [li.id]: {
                                ...current,
                                return_condition: e.target.value as ItemCondition,
                                is_reusable_on_return: e.target.value !== 'damaged',
                              },
                            }))
                          }
                          className="touch-target rounded-lg bg-[#344861] border border-slate-600 px-3 py-2 text-xs text-white"
                        >
                          <option value="new">New (Green Tag)</option>
                          <option value="used_good">Used Good (Green Tag)</option>
                          <option value="used_fair">Used Fair (Yellow Tag)</option>
                          <option value="damaged">Damaged (Red Tag / Zone Q)</option>
                        </select>

                        <label className="touch-target flex items-center gap-2 text-xs text-slate-200 px-2">
                          <input
                            type="checkbox"
                            checked={current.is_reusable_on_return}
                            onChange={(e) =>
                              setInspections((prev) => ({
                                ...prev,
                                [li.id]: { ...current, is_reusable_on_return: e.target.checked },
                              }))
                            }
                            className="h-4 w-4 accent-[#48F5C4]"
                          />
                          <span>Reusable (Return to stock)</span>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs text-slate-200 mb-1">Inspection Notes</label>
                <input
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Condition notes, cable pouch check, or Zone Q transfer..."
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="touch-target px-4 py-2 rounded-lg bg-[#101828] text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="touch-target px-4 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                >
                  Complete Intake Return
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
