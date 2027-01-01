'use client';

import React, { useState } from 'react';
import { FileText, Plus, ShieldAlert, X } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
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
            <h1 className="text-2xl font-bold text-white">{t.guidelines.title}</h1>
            <p className="text-xs text-slate-300 mt-0.5">{t.guidelines.subtitle}</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-xs px-4 py-2.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.guidelines.newSop}</span>
            </button>
          )}
        </div>

        {/* Scope Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScopeFilter('all')}
            className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              scopeFilter === 'all'
                ? 'bg-[#48F5C4] text-[#101828]'
                : 'bg-[#344861] text-slate-200 hover:text-white'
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
                    : 'bg-[#344861] text-slate-200 hover:text-white'
                }`}
              >
                {t.guidelines.scopes[s]}
              </button>
            )
          )}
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
                : 'bg-[#101828] text-[#48F5C4] border-[#455D7A]';

            return (
              <article
                key={g.id}
                className="bg-[#344861] rounded-xl p-5 border border-[#455D7A] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#48F5C4]" />
                    <span className="text-[11px] font-semibold uppercase text-[#48F5C4]">
                      {t.guidelines.scopes[g.scope]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#101828] text-slate-200">
                      {branch ? `${branch.code} ${t.guidelines.branchOnly}` : t.guidelines.globalSop}
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${badgeStyle}`}
                    >
                      {t.guidelines.priorities[g.severity_or_priority]}
                    </span>
                  </div>
                </div>

                <h2 className="text-base font-semibold text-white">{g.title}</h2>
                <p className="text-xs text-slate-200 leading-relaxed">{g.content}</p>

                {g.requires_acknowledgment && (
                  <div className="pt-2 border-t border-[#455D7A] flex items-center gap-1.5 text-[11px] text-[#48F5C4]">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{t.guidelines.ackRequired}</span>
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
              className="bg-[#344861] rounded-2xl max-w-lg w-full p-6 border border-[#455D7A] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">{t.guidelines.publishTitle}</h3>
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
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.guidelines.policyTitle}
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-200 mb-1">
                      {t.guidelines.scope}
                    </label>
                    <select
                      value={scope}
                      onChange={(e) => setScope(e.target.value as GuidelineScope)}
                      className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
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
                    <label className="block text-xs text-slate-200 mb-1">
                      {t.guidelines.priority}
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as GuidelinePriority)}
                      className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
                    >
                      <option value="info">{t.guidelines.priorities.info}</option>
                      <option value="important">{t.guidelines.priorities.important}</option>
                      <option value="critical">{t.guidelines.priorities.critical}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.guidelines.branchScope}
                  </label>
                  <select
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3 py-2 text-sm text-white"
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
                  <label className="block text-xs text-slate-200 mb-1">
                    {t.guidelines.procedureDetails}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full rounded-lg bg-[#101828] border border-[#455D7A] p-3 text-sm text-white"
                  />
                </div>
                <label className="touch-target flex items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={requiresAck}
                    onChange={(e) => setRequiresAck(e.target.checked)}
                    className="h-4 w-4 accent-[#48F5C4]"
                  />
                  <span>{t.guidelines.requireAck}</span>
                </label>
              </div>

              {error && <p className="text-xs text-red-300">{error}</p>}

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
