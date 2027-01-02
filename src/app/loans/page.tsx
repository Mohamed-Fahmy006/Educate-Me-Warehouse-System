'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardCheck,
  PackageCheck,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BranchPill } from '@/components/BranchPill';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import {
  loanRejectionSchema,
  loanRequestSchema,
  returnInspectionSchema,
} from '@/lib/validation/schemas';
import type { ItemCondition, LoanRequest, LoanStatus } from '@/types/database';

function LoanStepper({
  status,
  labels,
}: {
  status: LoanStatus;
  labels: {
    submitted: string;
    approved: string;
    issued: string;
    returned: string;
    overdue: string;
    rejected: string;
  };
}) {
  if (status === 'rejected') {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-950/60 border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-300">
        <X className="w-3 h-3" />
        <span>{labels.rejected}</span>
      </div>
    );
  }

  const activeIdx =
    status === 'pending' ? 0 : status === 'approved' ? 2 : status === 'overdue' ? 2 : 3;

  const steps = [
    { key: 'submitted', label: labels.submitted },
    { key: 'approved', label: labels.approved },
    { key: 'issued', label: labels.issued },
    { key: 'final', label: status === 'overdue' ? labels.overdue : labels.returned },
  ];

  return (
    <div className="flex items-center gap-1.5 flex-wrap" aria-label="Loan status">
      {steps.map((step, idx) => {
        const isDone = idx <= activeIdx;
        const isOverdueFinal = status === 'overdue' && idx === 3;
        return (
          <React.Fragment key={step.key}>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide border ${
                isOverdueFinal
                  ? 'bg-rose-950/70 text-rose-300 border-rose-500/40'
                  : isDone
                  ? status === 'pending' && idx === 0
                    ? 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                    : 'bg-[#101828]/90 text-[#48F5C4] border-[#48F5C4]/30'
                  : 'bg-[#344861]/40 text-[#94A3B8] border-white/[0.06]'
              }`}
            >
              {step.label}
            </span>
            {idx < steps.length - 1 && (
              <span className="text-[#94A3B8] text-[10px]" aria-hidden="true">
                →
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function LoansPage() {
  const {
    user,
    t,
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

  const [rejectTarget, setRejectTarget] = useState<LoanRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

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
            <h1 className="text-2xl font-bold text-[#F1F5F9] tracking-tight">{t.loans.title}</h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">{t.loans.subtitle}</p>
          </div>
          {canRequest && (
            <button
              type="button"
              onClick={() => setShowRequestForm((v) => !v)}
              title={showRequestForm ? t.loans.closeForm : t.loans.newRequest}
              aria-label={showRequestForm ? t.loans.closeForm : t.loans.newRequest}
              className="icon-action rounded-lg bg-[#48F5C4] text-[#101828] px-3.5 gap-2 font-semibold text-xs cursor-pointer"
            >
              {showRequestForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span className="hidden sm:inline">
                {showRequestForm ? t.loans.closeForm : t.loans.newRequest}
              </span>
            </button>
          )}
        </div>

        {/* Staff / Officer Loan Request Form */}
        {showRequestForm && canRequest && (
          <form
            onSubmit={handleSubmitLoan}
            className="bg-[#344861]/70 rounded-2xl p-6 border border-white/[0.08] space-y-5"
          >
            <h2 className="text-base font-bold text-[#F1F5F9]">{t.loans.submitTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">{t.loans.borrowerName}</label>
                <input
                  required
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">{t.loans.projectName}</label>
                <input
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder={t.loans.projectPlaceholder}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">
                  {t.loans.supervisingPm}
                </label>
                <input
                  required
                  value={projectManager}
                  onChange={(e) => setProjectManager(e.target.value)}
                  placeholder={t.loans.pmPlaceholder}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">{t.loans.checkoutDate}</label>
                <input
                  type="date"
                  required
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">{t.loans.durationDays}</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">{t.loans.notes}</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.loans.notesPlaceholder}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                />
              </div>
            </div>

            {/* Line Items + Contextual In-Line Warnings */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#CBD5E1]">
                  {t.loans.requestedItems}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setLineItems((prev) => [...prev, { item_id: '', quantity_requested: 1 }])
                  }
                  className="text-xs font-semibold text-[#48F5C4] hover:underline cursor-pointer"
                >
                  {t.loans.addLineItem}
                </button>
              </div>

              {lineItems.map((line, idx) => {
                const selectedInv = itemMap.get(line.item_id);
                const warningTags =
                  selectedInv?.physical_properties.filter((tag) =>
                    ['fragile', 'heavy', 'temperature_sensitive'].includes(tag)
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
                        className="touch-target flex-1 rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                      >
                        <option value="">{t.loans.selectItem}</option>
                        {branchItems.map((bi) => (
                          <option key={bi.id} value={bi.id}>
                            {bi.name} ({bi.quantity_available} {t.loans.avail} ·{' '}
                            {bi.storage_location})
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
                        className="touch-target w-28 rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9] tabular-nums"
                      />
                      {lineItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setLineItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove item row"
                          title="Remove"
                          className="icon-action rounded-lg bg-[#101828] border border-white/[0.06] text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {warningTags.length > 0 && (
                      <div
                        role="status"
                        className="rounded-lg bg-amber-950/60 border border-amber-500/30 px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">
                            {t.loans.handlingWarning} (
                            {warningTags.map((wt) => t.properties[wt]).join(', ')}):
                          </span>{' '}
                          {selectedInv?.item_guidelines ?? ''}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mandatory SOP Acknowledgment Toggle */}
            <label className="touch-target flex items-start gap-3 rounded-xl bg-[#344861]/40 border border-white/[0.06] p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={sopAcknowledged}
                onChange={(e) => setSopAcknowledged(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[#48F5C4] rounded"
              />
              <span className="text-xs text-[#CBD5E1] leading-relaxed">
                <strong className="text-[#48F5C4]">{t.loans.sopAckLabel}</strong>{' '}
                {t.loans.sopAckText}
              </span>
            </label>

            {formError && (
              <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 p-3 text-xs text-rose-200">
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="touch-target px-5 py-2.5 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
              >
                {t.loans.submitBtn}
              </button>
            </div>
          </form>
        )}

        {actionError && (
          <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 p-3 text-xs text-rose-200">
            {actionError}
          </div>
        )}

        {/* Loans Queue / Empty State */}
        {loans.length === 0 ? (
          <div className="bg-[#344861]/70 rounded-xl border border-white/[0.06] p-10 text-center flex flex-col items-center gap-3">
            <PackageCheck className="w-8 h-8 text-[#94A3B8]" strokeWidth={1.5} />
            <p className="text-sm font-medium text-[#CBD5E1]">{t.loans.emptyTitle}</p>
            {canRequest && (
              <button
                type="button"
                onClick={() => setShowRequestForm(true)}
                className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.loans.emptyCta}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {loans.map((loan) => {
              const wh = whMap.get(loan.warehouse_id);

              return (
                <div
                  key={loan.id}
                  className="bg-[#344861]/70 rounded-xl p-5 border border-white/[0.06] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <BranchPill code={wh?.code ?? 'BR'} compact />
                        <h3 className="text-base font-semibold text-[#F1F5F9]">
                          {loan.project_name}
                        </h3>
                      </div>

                      <LoanStepper status={loan.status} labels={t.loans.stepper} />

                      <p className="text-xs text-[#94A3B8] tabular-nums">
                        {t.loans.borrower}:{' '}
                        <span className="text-[#CBD5E1]">{loan.borrower_name}</span> ·{' '}
                        {t.loans.pm}: {loan.project_manager} · {t.loans.checkout}:{' '}
                        {loan.requested_date} → {t.loans.due}: {loan.expected_return_date}
                      </p>
                    </div>

                    {isOfficer && (
                      <div className="flex items-center gap-2 shrink-0">
                        {loan.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                const res = approveLoanRequest(loan.id);
                                if (!res.ok) setActionError(res.error ?? 'Error approving.');
                              }}
                              title={t.loans.approveIssue}
                              aria-label={t.loans.approveIssue}
                              className="icon-action rounded-lg bg-[#48F5C4] text-[#101828] cursor-pointer"
                            >
                              <Check className="w-5 h-5" strokeWidth={2} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                setRejectTarget(loan);
                              }}
                              title={t.loans.reject}
                              aria-label={t.loans.reject}
                              className="icon-action rounded-lg bg-rose-950/60 border border-rose-500/30 text-rose-300 cursor-pointer"
                            >
                              <X className="w-5 h-5" strokeWidth={2} />
                            </button>
                          </>
                        )}

                        {(loan.status === 'approved' || loan.status === 'overdue') && (
                          <button
                            type="button"
                            onClick={() => openReturnModal(loan)}
                            title={t.loans.intakeReturn}
                            aria-label={t.loans.intakeReturn}
                            className="icon-action rounded-lg bg-[#48F5C4] text-[#101828] cursor-pointer"
                          >
                            <RotateCcw className="w-5 h-5" strokeWidth={2} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#344861]/40 rounded-lg border border-white/[0.06] p-3 space-y-1.5">
                    {loan.items.map((li) => {
                      const inv = itemMap.get(li.item_id);
                      return (
                        <div
                          key={li.id}
                          className="flex flex-wrap items-center justify-between text-xs text-[#CBD5E1]"
                        >
                          <span>
                            <span className="tabular-nums">{li.quantity_requested}x</span>{' '}
                            <span className="font-medium text-[#F1F5F9]">
                              {inv?.name ?? 'Catalog Item'}
                            </span>
                          </span>
                          {li.return_condition && (
                            <span className="text-[11px] font-semibold">
                              <strong
                                className={
                                  li.return_condition === 'damaged'
                                    ? 'text-rose-300'
                                    : li.return_condition === 'used_fair'
                                    ? 'text-amber-300'
                                    : 'text-[#48F5C4]'
                                }
                              >
                                {li.return_condition === 'damaged'
                                  ? t.loans.returnTags.red
                                  : li.return_condition === 'used_fair'
                                  ? t.loans.returnTags.yellow
                                  : t.loans.returnTags.green}
                              </strong>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {loan.rejection_reason && (
                    <p className="text-xs text-rose-300">
                      {t.loans.rejectionReason}: {loan.rejection_reason}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Reject Modal */}
        {rejectTarget && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            onClick={() => setRejectTarget(null)}
          >
            <form
              onSubmit={handleConfirmReject}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#344861] rounded-2xl max-w-md w-full p-6 border border-white/[0.08] space-y-4"
            >
              <h3 className="text-base font-bold text-[#F1F5F9]">{t.loans.rejectTitle}</h3>
              <p className="text-xs text-[#CBD5E1]">
                {t.loans.rejectPrompt}{' '}
                <span className="text-[#F1F5F9] font-medium">{rejectTarget.project_name}</span>.
              </p>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder={t.loans.rejectPlaceholder}
                className="w-full rounded-lg bg-[#101828] border border-white/[0.06] p-3 text-sm text-[#F1F5F9]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="touch-target px-4 py-2 rounded-lg bg-[#101828] text-xs text-[#CBD5E1] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="touch-target px-4 py-2 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {t.loans.confirmReject}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Return Inspection Modal with Tactile Green / Yellow / Red Radio Cards */}
        {returnTarget && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setReturnTarget(null)}
          >
            <form
              onSubmit={handleConfirmReturn}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#344861] rounded-2xl max-w-lg w-full p-6 border border-white/[0.08] space-y-4"
            >
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-[#48F5C4]" />
                <h3 className="text-base font-bold text-[#F1F5F9]">{t.loans.returnTitle}</h3>
              </div>

              <div className="space-y-4">
                {returnTarget.items.map((li) => {
                  const inv = itemMap.get(li.item_id);
                  const current = inspections[li.id] ?? {
                    return_condition: 'used_good' as ItemCondition,
                    is_reusable_on_return: true,
                  };
                  const tagOptions: {
                    value: ItemCondition;
                    label: string;
                    dot: string;
                    activeStyle: string;
                  }[] = [
                    {
                      value: 'used_good',
                      label: t.loans.returnTags.green,
                      dot: 'bg-[#48F5C4]',
                      activeStyle: 'border-[#48F5C4] bg-[#101828]',
                    },
                    {
                      value: 'used_fair',
                      label: t.loans.returnTags.yellow,
                      dot: 'bg-amber-400',
                      activeStyle: 'border-amber-400 bg-amber-950/40',
                    },
                    {
                      value: 'damaged',
                      label: t.loans.returnTags.red,
                      dot: 'bg-rose-400',
                      activeStyle: 'border-rose-400 bg-rose-950/40',
                    },
                  ];

                  return (
                    <div
                      key={li.id}
                      className="bg-[#344861]/40 rounded-xl p-4 border border-white/[0.06] space-y-3"
                    >
                      <p className="text-xs font-semibold text-[#F1F5F9]">
                        <span className="tabular-nums">{li.quantity_issued}x</span>{' '}
                        {inv?.name ?? 'Item'}
                      </p>

                      <div className="grid grid-cols-1 gap-2" role="radiogroup">
                        {tagOptions.map((opt) => {
                          const selected =
                            current.return_condition === opt.value ||
                            (opt.value === 'used_good' && current.return_condition === 'new');
                          return (
                            <label
                              key={opt.value}
                              className={`touch-target flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                                selected
                                  ? `${opt.activeStyle} text-[#F1F5F9]`
                                  : 'border-white/[0.06] bg-[#101828]/60 text-[#CBD5E1] hover:border-white/20'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`condition-${li.id}`}
                                value={opt.value}
                                checked={selected}
                                onChange={() =>
                                  setInspections((prev) => ({
                                    ...prev,
                                    [li.id]: {
                                      return_condition: opt.value,
                                      is_reusable_on_return: opt.value !== 'damaged',
                                    },
                                  }))
                                }
                                className="sr-only"
                              />
                              <span className={`w-3 h-3 rounded-full shrink-0 ${opt.dot}`} />
                              <span>{opt.label}</span>
                            </label>
                          );
                        })}
                      </div>

                      <label className="touch-target flex items-center gap-2 text-xs text-[#CBD5E1] pt-1">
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
                        <span>{t.loans.reusableStock}</span>
                      </label>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">
                  {t.loans.inspectionNotes}
                </label>
                <input
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder={t.loans.inspectionPlaceholder}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="touch-target px-4 py-2 rounded-lg bg-[#101828] text-xs text-[#CBD5E1] cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="touch-target px-4 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                >
                  {t.loans.completeReturn}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
