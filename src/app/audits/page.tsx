'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BranchPill } from '@/components/BranchPill';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import type { AuditFrequency, ItemCondition } from '@/types/database';

export default function AuditsPage() {
  const { user, t, items, audits, warehouses, createAuditSession, signOffAudit } = useInventory();
  const whMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w])), [warehouses]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const [showAuditForm, setShowAuditForm] = useState(false);
  const [auditPeriod, setAuditPeriod] = useState('2027-01');
  const [frequency, setFrequency] = useState<AuditFrequency>('monthly');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [counts, setCounts] = useState<Record<string, { qty: number; condition: ItemCondition }>>({});
  const [escalationBanner, setEscalationBanner] = useState<string[]>([]);

  if (!user) return <LoginView />;
  if (user.role === 'staff') {
    return (
      <AppShell>
        <div className="bg-[#344861]/70 rounded-xl p-6 border border-white/[0.06] text-sm text-[#CBD5E1]">
          {t.audits.restricted}
        </div>
      </AppShell>
    );
  }

  const isOfficer = user.role === 'inventory_officer';
  const isManager = user.role === 'manager';

  const openNewAudit = () => {
    const initial: Record<string, { qty: number; condition: ItemCondition }> = {};
    items.forEach((item) => {
      initial[item.id] = { qty: item.quantity_total, condition: item.condition };
    });
    setCounts(initial);
    setEscalationBanner([]);
    setShowAuditForm(true);
  };

  const handleSubmitAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = items.map((item) => ({
      item_id: item.id,
      physical_quantity: counts[item.id]?.qty ?? item.quantity_total,
      recorded_condition: counts[item.id]?.condition ?? item.condition,
      action_required:
        (counts[item.id]?.qty ?? item.quantity_total) !== item.quantity_total
          ? 'stock correction'
          : null,
    }));

    const res = createAuditSession({
      audit_period: auditPeriod,
      frequency,
      summary_notes: summaryNotes,
      counts: payload,
    });

    if (res.ok) {
      setEscalationBanner(res.escalations);
      setShowAuditForm(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#F1F5F9] tracking-tight">{t.audits.title}</h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">{t.audits.subtitle}</p>
          </div>
          {isOfficer && (
            <button
              type="button"
              onClick={openNewAudit}
              title={t.audits.conductBtn}
              aria-label={t.audits.conductBtn}
              className="icon-action rounded-lg bg-[#48F5C4] text-[#101828] px-3.5 gap-2 font-semibold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span className="hidden sm:inline">{t.audits.conductBtn}</span>
            </button>
          )}
        </div>

        {escalationBanner.length > 0 && (
          <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-rose-200 text-sm font-semibold">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>{t.audits.escalationTitle}</span>
            </div>
            <ul className="list-disc list-inside text-xs text-rose-100 space-y-0.5">
              {escalationBanner.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {showAuditForm && isOfficer && (
          <form
            onSubmit={handleSubmitAudit}
            className="bg-[#344861]/70 rounded-2xl p-6 border border-white/[0.08] space-y-4"
          >
            <h2 className="text-base font-bold text-[#F1F5F9]">{t.audits.sheetTitle}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">{t.audits.period}</label>
                <input
                  required
                  value={auditPeriod}
                  onChange={(e) => setAuditPeriod(e.target.value)}
                  placeholder="2027-01"
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">{t.audits.frequency}</label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as AuditFrequency)}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                >
                  <option value="monthly">{t.audits.monthly}</option>
                  <option value="quarterly">{t.audits.quarterly}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#CBD5E1] mb-1">
                  {t.audits.summaryNotes}
                </label>
                <input
                  value={summaryNotes}
                  onChange={(e) => setSummaryNotes(e.target.value)}
                  placeholder={t.audits.summaryPlaceholder}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                />
              </div>
            </div>

            <div className="space-y-2">
              {items.map((item) => {
                const entry = counts[item.id] ?? {
                  qty: item.quantity_total,
                  condition: item.condition,
                };
                const variance = entry.qty - item.quantity_total;
                const isMissingDurable = item.category === 'durable_asset' && variance < 0;
                const isConsumableOver2Pct =
                  item.category === 'consumable' &&
                  item.quantity_total > 0 &&
                  Math.abs(variance) / item.quantity_total > 0.02;
                const isEscalation = isMissingDurable || isConsumableOver2Pct;
                const hasMinorVariance = variance !== 0 && !isEscalation;

                const rowBorder = isEscalation
                  ? 'border-rose-500/50 bg-rose-950/30'
                  : hasMinorVariance
                  ? 'border-amber-500/40 bg-amber-950/20'
                  : 'border-white/[0.06] bg-[#344861]/40';

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${rowBorder}`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-[#F1F5F9]">{item.name}</p>
                        {isEscalation && (
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-rose-950/80 text-rose-300 border border-rose-500/40">
                            {t.audits.escalationInline}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#94A3B8] tabular-nums">
                        {t.audits.systemQty}: {item.quantity_total} · {t.audits.location}:{' '}
                        <span dir="ltr">{item.storage_location}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <label className="text-xs text-[#CBD5E1]">{t.audits.physical}:</label>
                      <input
                        type="number"
                        min={0}
                        value={entry.qty}
                        onChange={(e) =>
                          setCounts((prev) => ({
                            ...prev,
                            [item.id]: { ...entry, qty: Number(e.target.value) },
                          }))
                        }
                        className="touch-target w-24 rounded-lg bg-[#101828] border border-white/[0.08] px-2.5 py-1.5 text-sm text-[#F1F5F9] tabular-nums"
                      />
                      <span
                        dir="ltr"
                        className={`text-xs font-bold tabular-nums px-2 py-1 rounded-md min-w-[48px] text-center ${
                          isEscalation
                            ? 'bg-rose-950/80 text-rose-300 border border-rose-500/30'
                            : hasMinorVariance
                            ? 'bg-amber-950/80 text-amber-300 border border-amber-500/30'
                            : 'bg-[#101828]/80 text-[#48F5C4]'
                        }`}
                      >
                        {variance >= 0 ? `+${variance}` : variance}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAuditForm(false)}
                className="touch-target px-4 py-2 rounded-lg bg-[#101828] text-xs text-[#CBD5E1] cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="touch-target px-4 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
              >
                {t.audits.submitAudit}
              </button>
            </div>
          </form>
        )}

        {/* Audit History / Empty State */}
        {audits.length === 0 ? (
          <div className="bg-[#344861]/70 rounded-xl border border-white/[0.06] p-10 text-center flex flex-col items-center gap-3">
            <ClipboardCheck className="w-8 h-8 text-[#94A3B8]" strokeWidth={1.5} />
            <p className="text-sm font-medium text-[#CBD5E1]">{t.audits.emptyTitle}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {audits.map((audit) => {
              const wh = whMap.get(audit.warehouse_id);
              return (
                <div
                  key={audit.id}
                  className="bg-[#344861]/70 rounded-xl p-5 border border-white/[0.06] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <ClipboardCheck className="w-4 h-4 text-[#48F5C4]" />
                        <BranchPill code={wh?.code ?? 'BR'} compact />
                        <h3 className="text-base font-semibold text-[#F1F5F9] tabular-nums">
                          {audit.audit_period} (
                          {audit.frequency === 'monthly' ? t.audits.monthly : t.audits.quarterly})
                        </h3>
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                        {t.audits.auditDate}: {audit.audit_date} ·{' '}
                        {audit.signed_off_at ? t.audits.signedOff : t.audits.awaitingSignOff}
                      </p>
                    </div>

                    {isManager && !audit.signed_off_at && (
                      <button
                        type="button"
                        onClick={() => signOffAudit(audit.id)}
                        title={t.audits.signOffBtn}
                        aria-label={t.audits.signOffBtn}
                        className="icon-action rounded-lg bg-[#48F5C4] text-[#101828] px-3.5 gap-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t.audits.signOffBtn}</span>
                      </button>
                    )}
                  </div>

                  {audit.summary_notes && (
                    <p className="text-xs text-[#CBD5E1]">{audit.summary_notes}</p>
                  )}

                  <div className="bg-[#344861]/40 rounded-lg border border-white/[0.06] p-3 space-y-1.5">
                    {audit.items.map((ai) => {
                      const inv = itemMap.get(ai.item_id);
                      return (
                        <div
                          key={ai.id}
                          className="flex items-center justify-between text-xs text-[#CBD5E1]"
                        >
                          <span>{inv?.name ?? 'Catalog Item'}</span>
                          <span className="tabular-nums">
                            {t.audits.system}: {ai.system_quantity} | {t.audits.physical}:{' '}
                            {ai.physical_quantity} |{' '}
                            <strong
                              className={ai.discrepancy === 0 ? 'text-[#48F5C4]' : 'text-rose-300'}
                            >
                              {t.audits.variance}:{' '}
                              {ai.discrepancy >= 0 ? `+${ai.discrepancy}` : ai.discrepancy}
                            </strong>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
