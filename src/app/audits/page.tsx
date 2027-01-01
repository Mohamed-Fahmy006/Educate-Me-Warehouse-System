'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import type { AuditFrequency, ItemCondition } from '@/types/database';

export default function AuditsPage() {
  const { user, items, audits, warehouses, createAuditSession, signOffAudit } = useInventory();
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
        <div className="bg-[#344861] rounded-xl p-6 text-sm text-slate-200">
          Access Restricted: Staff accounts do not have access to audit scheduling or count sheets.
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
            <h1 className="text-2xl font-bold text-white">Monthly & Quarterly Inventory Audits</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Independent physical counts, variance reconciliation, and &gt;2% / missing durable
              asset escalation.
            </p>
          </div>
          {isOfficer && (
            <button
              type="button"
              onClick={openNewAudit}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-xs px-4 py-2.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Conduct Physical Audit</span>
            </button>
          )}
        </div>

        {escalationBanner.length > 0 && (
          <div className="rounded-xl bg-red-950/60 border border-red-400/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-red-200 text-sm font-semibold">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span>Automatic Escalation Triggered to Programs Manager</span>
            </div>
            <ul className="list-disc list-inside text-xs text-red-100 space-y-0.5">
              {escalationBanner.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {showAuditForm && isOfficer && (
          <form
            onSubmit={handleSubmitAudit}
            className="bg-[#344861] rounded-2xl p-6 border border-[#48F5C4]/40 space-y-4"
          >
            <h2 className="text-base font-bold text-white">Physical Reconciliation Sheet</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-200 mb-1">Audit Period</label>
                <input
                  required
                  value={auditPeriod}
                  onChange={(e) => setAuditPeriod(e.target.value)}
                  placeholder="2027-01 or 2027-Q1"
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-200 mb-1">Frequency</label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as AuditFrequency)}
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                >
                  <option value="monthly">Monthly (Last Friday)</option>
                  <option value="quarterly">Quarterly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-200 mb-1">Summary Notes</label>
                <input
                  value={summaryNotes}
                  onChange={(e) => setSummaryNotes(e.target.value)}
                  placeholder="Variance findings..."
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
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
                return (
                  <div
                    key={item.id}
                    className="bg-[#101828] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">{item.name}</p>
                      <p className="text-xs text-slate-400">
                        System Qty: {item.quantity_total} · Location: {item.storage_location}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-300">Physical:</label>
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
                        className="touch-target w-24 rounded-lg bg-[#344861] border border-slate-600 px-2.5 py-1.5 text-sm text-white"
                      />
                      <span
                        className={`text-xs font-semibold w-16 text-right ${
                          variance === 0 ? 'text-[#48F5C4]' : 'text-red-300'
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
                className="touch-target px-4 py-2 rounded-lg bg-[#101828] text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="touch-target px-4 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
              >
                Submit Audit Report
              </button>
            </div>
          </form>
        )}

        {/* Audit History */}
        <div className="space-y-4">
          {audits.map((audit) => {
            const wh = whMap.get(audit.warehouse_id);
            return (
              <div
                key={audit.id}
                className="bg-[#344861] rounded-xl p-5 border border-slate-600/50 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4 text-[#48F5C4]" />
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#101828] text-[#48F5C4]">
                        {wh?.code ?? 'BR'}
                      </span>
                      <h3 className="text-base font-semibold text-white">
                        {audit.audit_period} ({audit.frequency})
                      </h3>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      Audit Date: {audit.audit_date} ·{' '}
                      {audit.signed_off_at ? 'Manager Signed Off' : 'Awaiting Manager Sign-off'}
                    </p>
                  </div>

                  {isManager && !audit.signed_off_at && (
                    <button
                      type="button"
                      onClick={() => signOffAudit(audit.id)}
                      className="touch-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Sign Off Audit</span>
                    </button>
                  )}
                </div>

                {audit.summary_notes && (
                  <p className="text-xs text-slate-200">{audit.summary_notes}</p>
                )}

                <div className="bg-[#101828] rounded-lg p-3 space-y-1.5">
                  {audit.items.map((ai) => {
                    const inv = itemMap.get(ai.item_id);
                    return (
                      <div
                        key={ai.id}
                        className="flex items-center justify-between text-xs text-slate-200"
                      >
                        <span>{inv?.name ?? 'Catalog Item'}</span>
                        <span>
                          System: {ai.system_quantity} | Physical: {ai.physical_quantity} |{' '}
                          <strong
                            className={
                              ai.discrepancy === 0 ? 'text-[#48F5C4]' : 'text-red-300'
                            }
                          >
                            Variance: {ai.discrepancy >= 0 ? `+${ai.discrepancy}` : ai.discrepancy}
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
      </div>
    </AppShell>
  );
}
