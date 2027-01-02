'use client';

import React, { useState } from 'react';
import { FileText, Plus, RotateCcw, ShieldAlert, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BranchPill } from '@/components/BranchPill';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import { guidelineSchema } from '@/lib/validation/schemas';
import type { GuidelinePriority, GuidelineScope } from '@/types/database';

export default function GuidelinesPage() {
  const { user, t, guidelines, warehouses, createGuideline } = useInventory();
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
            <h1 className="text-2xl font-bold text-[#F1F5F9] tracking-tight">
              {t.guidelines.title}
            </h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">{t.guidelines.subtitle}</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              title={t.guidelines.newSop}
              aria-label={t.guidelines.newSop}
              className="icon-action rounded-lg bg-[#48F5C4] text-[#101828] px-3.5 gap-2 font-semibold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span className="hidden sm:inline">{t.guidelines.newSop}</span>
            </button>
          )}
        </div>

        {/* Scope Filter Pills */}
        <div className="flex flex-wrap gap-2 bg-[#344861]/40 p-1.5 rounded-xl border border-white/[0.06]">
          <button
            type="button"
            onClick={() => setScopeFilter('all')}
            className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              scopeFilter === 'all'
                ? 'bg-[#48F5C4] text-[#101828]'
                : 'text-[#CBD5E1] hover:text-[#F1F5F9]'
            }`}
          >
            {t.guidelines.all}
          </button>
          {(['facility', 'warehouse', 'safety', 'handling', 'loan_policy', 'audit'] as const).map(
            (s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScopeFilter(s)}
                className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  scopeFilter === s
                    ? 'bg-[#48F5C4] text-[#101828]'
                    : 'text-[#CBD5E1] hover:text-[#F1F5F9]'
                }`}
              >
                {t.guidelines.scopes[s]}
              </button>
            )
          )}
        </div>

        {/* Empty State or Categorized SOP Cards */}
        {filtered.length === 0 ? (
          <div className="bg-[#344861]/70 rounded-xl border border-white/[0.06] p-10 text-center flex flex-col items-center gap-3">
            <FileText className="w-8 h-8 text-[#94A3B8]" strokeWidth={1.5} />
            <p className="text-sm font-medium text-[#CBD5E1]">{t.guidelines.emptyTitle}</p>
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.resetFilters}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((g) => {
              const branch = warehouses.find((w) => w.id === g.warehouse_id);
              const badgeStyle =
                g.severity_or_priority === 'critical'
                  ? 'bg-rose-950/60 text-rose-300 border-rose-500/30'
                  : g.severity_or_priority === 'important'
                  ? 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                  : 'bg-[#101828]/80 text-[#48F5C4] border-white/[0.06]';

              return (
                <article
                  key={g.id}
                  className="bg-[#344861]/70 rounded-xl p-5 border border-white/[0.06] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#48F5C4]" strokeWidth={1.75} />
                      <span className="text-[11px] font-semibold uppercase text-[#48F5C4]">
                        {t.guidelines.scopes[g.scope]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {branch ? (
                        <BranchPill code={branch.code} compact />
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#101828]/80 border border-white/[0.06] text-[#CBD5E1]">
                          {t.guidelines.globalSop}
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${badgeStyle}`}
                      >
                        {t.guidelines.priorities[g.severity_or_priority]}
                      </span>
                    </div>
                  </div>

                  <h2 className="text-base font-semibold text-[#F1F5F9]">{g.title}</h2>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">{g.content}</p>

                  {g.requires_acknowledgment && (
                    <div className="pt-2 border-t border-white/[0.06] flex items-center gap-1.5 text-[11px] text-[#48F5C4]">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>{t.guidelines.ackRequired}</span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Add SOP Modal */}
        {showAdd && canManage && (
          <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
            onClick={() => setShowAdd(false)}
          >
            <form
              onSubmit={handleSubmit}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#344861] rounded-2xl max-w-lg w-full p-6 border border-white/[0.08] space-y-4 drawer-transition"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#F1F5F9]">{t.guidelines.publishTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  aria-label="Close"
                  className="icon-action rounded-lg bg-[#101828] border border-white/[0.06] text-[#CBD5E1] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#CBD5E1] mb-1">
                    {t.guidelines.policyTitle}
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#CBD5E1] mb-1">
                      {t.guidelines.scope}
                    </label>
                    <select
                      value={scope}
                      onChange={(e) => setScope(e.target.value as GuidelineScope)}
                      className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                    >
                      <option value="warehouse">{t.guidelines.scopes.warehouse}</option>
                      <option value="facility">{t.guidelines.scopes.facility}</option>
                      <option value="handling">{t.guidelines.scopes.handling}</option>
                      <option value="safety">{t.guidelines.scopes.safety}</option>
                      <option value="audit">{t.guidelines.scopes.audit}</option>
                      <option value="loan_policy">{t.guidelines.scopes.loan_policy}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#CBD5E1] mb-1">
                      {t.guidelines.priority}
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as GuidelinePriority)}
                      className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                    >
                      <option value="info">{t.guidelines.priorities.info}</option>
                      <option value="important">{t.guidelines.priorities.important}</option>
                      <option value="critical">{t.guidelines.priorities.critical}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#CBD5E1] mb-1">
                    {t.guidelines.branchScope}
                  </label>
                  <select
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
                  >
                    <option value="">{t.guidelines.globalAll}</option>
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#CBD5E1] mb-1">
                    {t.guidelines.procedureDetails}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full rounded-lg bg-[#101828] border border-white/[0.06] p-3 text-sm text-[#F1F5F9]"
                  />
                </div>
                <label className="touch-target flex items-center gap-2 text-xs text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={requiresAck}
                    onChange={(e) => setRequiresAck(e.target.checked)}
                    className="h-4 w-4 accent-[#48F5C4]"
                  />
                  <span>{t.guidelines.requireAck}</span>
                </label>
              </div>

              {error && <p className="text-xs text-rose-300">{error}</p>}

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="touch-target px-4 py-2 rounded-lg bg-[#48F5C4] text-[#101828] text-xs font-semibold cursor-pointer"
                >
                  {t.guidelines.publishBtn}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
