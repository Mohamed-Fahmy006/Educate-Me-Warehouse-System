'use client';

import React, { useState } from 'react';
import { FileText, Plus, ShieldAlert, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import { guidelineSchema } from '@/lib/validation/schemas';
import type { GuidelinePriority, GuidelineScope } from '@/types/database';

export default function GuidelinesPage() {
  const { user, guidelines, warehouses, createGuideline } = useInventory();
  const [scopeFilter, setScopeFilter] = useState<'all' | GuidelineScope>('all');
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<GuidelineScope>('handling');
  const [priority, setPriority] = useState<GuidelinePriority>('important');
  const [content, setContent] = useState('');
  const [requiresAck, setRequiresAck] = useState(false);
  const [warehouseId, setWarehouseId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  if (!user) return <LoginView />;

  const canManage = user.role === 'manager' || user.role === 'inventory_officer';
  const filtered = guidelines.filter((g) => scopeFilter === 'all' || g.scope === scopeFilter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = guidelineSchema.safeParse({
      warehouse_id: warehouseId || null,
      scope,
      title,
      content,
      severity_or_priority: priority,
      requires_acknowledgment: requiresAck,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid guideline.');
      return;
    }
    createGuideline(parsed.data);
    setShowAdd(false);
    setTitle('');
    setContent('');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Warehouse & Facility Guidelines (SOPs)</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Centralized institutional safety, zoning, packing, loan, and audit procedures.
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-xs px-4 py-2.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New SOP Policy</span>
            </button>
          )}
        </div>

        {/* Scope Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {(
            ['all', 'facility', 'warehouse', 'safety', 'handling', 'loan_policy', 'audit'] as const
          ).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScopeFilter(s)}
              className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                scopeFilter === s
                  ? 'bg-[#48F5C4] text-[#101828]'
                  : 'bg-[#344861] text-slate-200 hover:text-white'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Categorized SOP Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((g) => {
            const branch = warehouses.find((w) => w.id === g.warehouse_id);
            const badgeStyle =
              g.severity_or_priority === 'critical'
                ? 'bg-red-950/70 text-red-200 border-red-500/50'
                : g.severity_or_priority === 'important'
                ? 'bg-amber-950/60 text-amber-200 border-amber-500/40'
                : 'bg-[#101828] text-[#48F5C4] border-slate-600';

            return (
              <article
                key={g.id}
                className="bg-[#344861] rounded-xl p-5 border border-slate-600/50 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#48F5C4]" />
                    <span className="text-[11px] font-semibold uppercase text-[#48F5C4]">
                      {g.scope.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#101828] text-slate-200">
                      {branch ? `${branch.code} Only` : 'Global SOP'}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${badgeStyle}`}
                    >
                      {g.severity_or_priority}
                    </span>
                  </div>
                </div>

                <h2 className="text-base font-semibold text-white">{g.title}</h2>
                <p className="text-xs text-slate-200 leading-relaxed">{g.content}</p>

                {g.requires_acknowledgment && (
                  <div className="pt-2 border-t border-slate-600/50 flex items-center gap-1.5 text-[11px] text-[#48F5C4]">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Staff acknowledgment required during loan submission</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Add SOP Modal */}
        {showAdd && canManage && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            onClick={() => setShowAdd(false)}
          >
            <form
              onSubmit={handleSubmit}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#344861] rounded-2xl max-w-lg w-full p-6 border border-slate-500/50 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Publish Facility Guideline</h3>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="touch-target flex items-center justify-center rounded-lg bg-[#101828] text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-200 mb-1">Title</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-200 mb-1">Scope</label>
                    <select
                      value={scope}
                      onChange={(e) => setScope(e.target.value as GuidelineScope)}
                      className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                    >
                      <option value="warehouse">Warehouse</option>
                      <option value="facility">Facility</option>
                      <option value="handling">Handling</option>
                      <option value="safety">Safety</option>
                      <option value="audit">Audit</option>
                      <option value="loan_policy">Loan Policy</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-200 mb-1">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as GuidelinePriority)}
                      className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                    >
                      <option value="info">Info</option>
                      <option value="important">Important</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">Branch Scope</label>
                  <select
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3 py-2 text-sm text-white"
                  >
                    <option value="">Global (All Branches)</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">Procedure Details</label>
                  <textarea
                    rows={4}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full rounded-lg bg-[#101828] border border-slate-600 p-3 text-sm text-white"
                  />
                </div>
                <label className="touch-target flex items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={requiresAck}
                    onChange={(e) => setRequiresAck(e.target.checked)}
                    className="h-4 w-4 accent-[#48F5C4]"
                  />
                  <span>Require Staff acknowledgment on loan requests</span>
                </label>
              </div>

              {error && <p className="text-xs text-red-300">{error}</p>}

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="touch-target px-4 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                >
                  Publish SOP
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
