'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Clock,
  Download,
  FileDown,
  Package,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { BranchPill } from '@/components/BranchPill';
import { useInventory } from '@/context/InventoryContext';
import { exportOperationalCsv, triggerPdfBriefPrint } from '@/lib/export-utils';

export function OverviewDashboard() {
  const {
    user,
    t,
    warehouses,
    selectedWarehouseId,
    setSelectedWarehouseId,
    items,
    loans,
    audits,
  } = useInventory();

  const whMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w])), [warehouses]);

  const branchLabel =
    selectedWarehouseId === 'ALL'
      ? t.dashboard.allBranches
      : whMap.get(selectedWarehouseId)?.name ?? 'Branch';

  const metrics = useMemo(() => {
    const pendingApprovals = loans.filter((l) => l.status === 'pending').length;
    const overdueLoans = loans.filter((l) => l.status === 'overdue');
    const activeLoans = loans.filter((l) => l.status === 'approved' || l.status === 'overdue');
    const lowStockItems = items.filter((i) => i.quantity_available <= i.min_threshold);
    const damagedItems = items.filter((i) => i.condition === 'damaged');

    const totalUnits = items.reduce((acc, i) => acc + i.quantity_total, 0);
    const consumableUnits = items
      .filter((i) => i.category === 'consumable')
      .reduce((acc, i) => acc + i.quantity_total, 0);

    const pctConsumable = totalUnits ? Math.round((consumableUnits / totalUnits) * 100) : 0;
    const pctDurable = totalUnits ? 100 - pctConsumable : 0;

    const condCounts = {
      new: items.filter((i) => i.condition === 'new').length,
      used_good: items.filter((i) => i.condition === 'used_good').length,
      used_fair: items.filter((i) => i.condition === 'used_fair').length,
      damaged: damagedItems.length,
    };
    const totalItemsCount = items.length || 1;
    const hasEscalation = audits.some((a) => a.items.some((ai) => ai.discrepancy !== 0));

    return {
      pendingApprovals,
      overdueLoans,
      activeLoans,
      lowStockItems,
      damagedItems,
      pctConsumable,
      pctDurable,
      condCounts,
      totalItemsCount,
      hasEscalation,
    };
  }, [items, loans, audits]);

  const formatNumber = (value: number) => new Intl.NumberFormat('en-US').format(value);

  if (!user) return null;

  return (
    <div className="space-y-6">
      {/* Compact Header with Icon Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-xl sm:text-2xl font-bold text-[#F1F5F9] tracking-tight">
          {user.role === 'manager'
            ? t.dashboard.managerTitle
            : user.role === 'inventory_officer'
            ? t.dashboard.officerTitle
            : t.dashboard.staffTitle}
        </h1>

        {(user.role === 'manager' || user.role === 'inventory_officer') && (
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => exportOperationalCsv(branchLabel, items, loans, warehouses)}
              title={t.dashboard.exportCsv}
              aria-label={t.dashboard.exportCsv}
              className="icon-action rounded-lg bg-[#344861]/70 hover:bg-[#344861] border border-white/[0.06] text-[#48F5C4] cursor-pointer"
            >
              <Download className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={triggerPdfBriefPrint}
              title={t.dashboard.pdfBrief}
              aria-label={t.dashboard.pdfBrief}
              className="icon-action rounded-lg bg-[#48F5C4] text-[#101828] hover:opacity-90 cursor-pointer"
            >
              <FileDown className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>

      {/* Manager Branch Switcher */}
      {user.role === 'manager' && (
        <div
          className="inline-flex flex-wrap items-center gap-1.5 bg-[#344861]/40 rounded-xl p-1.5 border border-white/[0.06] no-print"
          role="group"
          aria-label="Branch Filter"
        >
          <button
            type="button"
            onClick={() => setSelectedWarehouseId('ALL')}
            className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              selectedWarehouseId === 'ALL'
                ? 'bg-[#48F5C4] text-[#101828]'
                : 'text-[#CBD5E1] hover:text-[#F1F5F9]'
            }`}
          >
            {t.dashboard.allBranches}
          </button>
          {warehouses.map((wh) => (
            <button
              key={wh.id}
              type="button"
              onClick={() => setSelectedWarehouseId(wh.id)}
              className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                selectedWarehouseId === wh.id
                  ? 'bg-[#48F5C4] text-[#101828]'
                  : 'text-[#CBD5E1] hover:text-[#F1F5F9]'
              }`}
            >
              {wh.city} ({wh.code})
            </button>
          ))}
        </div>
      )}

      {/* Icon-Led Big-Number KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#344861]/70 rounded-xl p-5 sm:p-6 border border-white/[0.06] flex flex-col items-start text-start gap-3">
          <Clock
            className={`w-7 h-7 ${metrics.pendingApprovals > 0 ? 'text-amber-400' : 'text-[#48F5C4]'}`}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-[#48F5C4]">
              {formatNumber(metrics.pendingApprovals)}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] mt-1.5">
              {t.dashboard.pendingApprovals}
            </p>
          </div>
        </div>

        <div className="bg-[#344861]/70 rounded-xl p-5 sm:p-6 border border-white/[0.06] flex flex-col items-start text-start gap-3">
          <PackageCheck
            className={`w-7 h-7 ${metrics.overdueLoans.length > 0 ? 'text-rose-400' : 'text-[#48F5C4]'}`}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <p className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-[#48F5C4]">
                {formatNumber(metrics.activeLoans.length)}
              </p>
              {metrics.overdueLoans.length > 0 && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-300 bg-rose-950/60 px-2 py-0.5 rounded-md border border-rose-500/30 tabular-nums">
                  {formatNumber(metrics.overdueLoans.length)} {t.dashboard.overdue}
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] mt-1.5">
              {t.dashboard.activeOverdue}
            </p>
          </div>
        </div>

        <div className="bg-[#344861]/70 rounded-xl p-5 sm:p-6 border border-white/[0.06] flex flex-col items-start text-start gap-3">
          <AlertCircle
            className={`w-7 h-7 ${metrics.lowStockItems.length > 0 ? 'text-amber-400' : 'text-[#48F5C4]'}`}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-[#48F5C4]">
              {formatNumber(metrics.lowStockItems.length)}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] mt-1.5">
              {t.dashboard.lowStock}
            </p>
          </div>
        </div>

        <div className="bg-[#344861]/70 rounded-xl p-5 sm:p-6 border border-white/[0.06] flex flex-col items-start text-start gap-3">
          {metrics.hasEscalation ? (
            <ShieldAlert className="w-7 h-7 text-rose-400" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-7 h-7 text-[#48F5C4]" strokeWidth={1.5} aria-hidden="true" />
          )}
          <div>
            <p
              className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                metrics.hasEscalation ? 'text-rose-300' : 'text-[#48F5C4]'
              }`}
            >
              {metrics.hasEscalation ? t.dashboard.variance : t.dashboard.compliant}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8] mt-1.5">
              {t.dashboard.auditStatus}
            </p>
          </div>
        </div>
      </div>

      {/* Primary Focal Widget (2/3) + Compact Stock Summary (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <section className="lg:col-span-2 bg-[#344861]/70 rounded-xl p-5 sm:p-6 border border-white/[0.06]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-[#F1F5F9]">
                {t.dashboard.priorityExceptions}
              </h2>
            </div>
            <span className="text-xs text-[#94A3B8]">{branchLabel}</span>
          </div>

          <div className="space-y-3">
            {metrics.overdueLoans.map((loan) => {
              const code = whMap.get(loan.warehouse_id)?.code ?? 'BR';
              const firstItem = items.find((i) => i.id === loan.items[0]?.item_id);
              return (
                <div
                  key={loan.id}
                  className="rounded-lg bg-[#344861]/40 border border-white/[0.06] border-s-4 border-s-rose-400 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="text-sm min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <BranchPill code={code} compact />
                      <p className="font-medium text-[#F1F5F9] truncate">
                        <span className="text-rose-300 font-semibold">{t.dashboard.overdue}:</span>{' '}
                        <span className="tabular-nums">
                          {loan.items[0]?.quantity_issued ?? loan.items[0]?.quantity_requested}x
                        </span>{' '}
                        {firstItem?.name ?? 'Equipment'}
                      </p>
                    </div>
                    <p className="text-xs text-[#94A3B8] truncate tabular-nums">
                      {loan.project_name} · {loan.borrower_name} · {loan.expected_return_date}
                    </p>
                  </div>
                  <Link
                    href="/loans"
                    title={t.dashboard.review}
                    aria-label={t.dashboard.review}
                    className="icon-action rounded-lg bg-[#101828]/80 border border-white/[0.06] text-[#48F5C4] shrink-0"
                  >
                    <ArrowRight className="w-4 h-4 rtl-flip" strokeWidth={1.75} />
                  </Link>
                </div>
              );
            })}

            {metrics.damagedItems.map((item) => {
              const code = whMap.get(item.warehouse_id)?.code ?? 'BR';
              return (
                <div
                  key={item.id}
                  className="rounded-lg bg-[#344861]/40 border border-white/[0.06] border-s-4 border-s-rose-400 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="text-sm min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <BranchPill code={code} compact />
                      <p className="font-medium text-[#F1F5F9] truncate">
                        <span className="text-rose-300 font-semibold">
                          {t.dashboard.condDamaged}:
                        </span>{' '}
                        {item.name}
                      </p>
                    </div>
                    <p className="text-xs text-[#94A3B8] truncate" dir="ltr">
                      {item.storage_location}
                    </p>
                  </div>
                  <Link
                    href="/catalog"
                    title={t.dashboard.view}
                    aria-label={t.dashboard.view}
                    className="icon-action rounded-lg bg-[#101828]/80 border border-white/[0.06] text-[#48F5C4] shrink-0"
                  >
                    <ArrowRight className="w-4 h-4 rtl-flip" strokeWidth={1.75} />
                  </Link>
                </div>
              );
            })}

            {metrics.lowStockItems.map((item) => {
              const code = whMap.get(item.warehouse_id)?.code ?? 'BR';
              return (
                <div
                  key={`low-${item.id}`}
                  className="rounded-lg bg-[#344861]/40 border border-white/[0.06] border-s-4 border-s-amber-400 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="text-sm min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <BranchPill code={code} compact />
                      <p className="font-medium text-[#F1F5F9] truncate">
                        <span className="text-amber-300 font-semibold">
                          {t.dashboard.lowStock}:
                        </span>{' '}
                        {item.name}
                      </p>
                    </div>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {formatNumber(item.quantity_available)} / {formatNumber(item.min_threshold)}
                    </p>
                  </div>
                  <Link
                    href="/catalog"
                    title={t.dashboard.catalog}
                    aria-label={t.dashboard.catalog}
                    className="icon-action rounded-lg bg-[#101828]/80 border border-white/[0.06] text-[#48F5C4] shrink-0"
                  >
                    <ArrowRight className="w-4 h-4 rtl-flip" strokeWidth={1.75} />
                  </Link>
                </div>
              );
            })}

            {metrics.overdueLoans.length === 0 &&
              metrics.damagedItems.length === 0 &&
              metrics.lowStockItems.length === 0 && (
                <div className="rounded-lg bg-[#344861]/40 border border-white/[0.06] px-4 py-8 text-center text-sm text-[#CBD5E1]">
                  {t.dashboard.noExceptions} {branchLabel}.
                </div>
              )}
          </div>
        </section>

        {/* Secondary Summary Widget */}
        <section className="bg-[#344861]/70 rounded-xl p-5 sm:p-6 border border-white/[0.06] space-y-5">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#48F5C4]" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-[#F1F5F9]">{t.dashboard.stockHealth}</h2>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#CBD5E1]">{t.dashboard.consumables}</span>
                <span className="text-[#48F5C4] font-semibold tabular-nums">
                  {metrics.pctConsumable}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#101828] overflow-hidden">
                <div
                  className="h-full bg-[#48F5C4] rounded-full transition-all duration-200"
                  style={{ width: `${metrics.pctConsumable}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#CBD5E1]">{t.dashboard.durableAssets}</span>
                <span className="text-sky-300 font-semibold tabular-nums">
                  {metrics.pctDurable}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#101828] overflow-hidden">
                <div
                  className="h-full bg-sky-400 rounded-full transition-all duration-200"
                  style={{ width: `${metrics.pctDurable}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
            {[
              { label: t.dashboard.condNew, count: metrics.condCounts.new, color: 'bg-[#48F5C4]' },
              {
                label: t.dashboard.condUsedGood,
                count: metrics.condCounts.used_good,
                color: 'bg-sky-400',
              },
              {
                label: t.dashboard.condUsedFair,
                count: metrics.condCounts.used_fair,
                color: 'bg-amber-400',
              },
              {
                label: t.dashboard.condDamaged,
                count: metrics.condCounts.damaged,
                color: 'bg-rose-400',
              },
            ].map((row) => {
              const pct = Math.round((row.count / metrics.totalItemsCount) * 100);
              return (
                <div key={row.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${row.color}`} />
                    <span className="text-[#CBD5E1]">{row.label}</span>
                  </div>
                  <span className="text-[#94A3B8] font-medium tabular-nums">
                    {formatNumber(row.count)} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
