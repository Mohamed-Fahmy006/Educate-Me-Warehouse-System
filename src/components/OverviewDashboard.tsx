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
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          {user.role === 'manager'
            ? t.dashboard.managerTitle
            : user.role === 'inventory_officer'
            ? t.dashboard.officerTitle
            : t.dashboard.staffTitle}
        </h1>

        {(user.role === 'manager' || user.role === 'inventory_officer') && (
          <div className="flex items-center gap-2.5 no-print">
            <button
              type="button"
              onClick={() => exportOperationalCsv(branchLabel, items, loans, warehouses)}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#344861] hover:bg-[#3E5573] border border-[#455D7A] px-3.5 py-2 text-xs font-medium text-white transition-colors duration-150 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#48F5C4]" />
              <span>{t.dashboard.exportCsv}</span>
            </button>
            <button
              type="button"
              onClick={triggerPdfBriefPrint}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] px-3.5 py-2 text-xs font-semibold hover:opacity-90 transition-opacity duration-150 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>{t.dashboard.pdfBrief}</span>
            </button>
          </div>
        )}
      </div>

      {/* Manager Branch Switcher */}
      {user.role === 'manager' && (
        <div
          className="inline-flex flex-wrap items-center gap-1.5 bg-[#344861] rounded-xl p-1.5 border border-[#455D7A] no-print"
          role="group"
          aria-label="Branch Filter"
        >
          <button
            type="button"
            onClick={() => setSelectedWarehouseId('ALL')}
            className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              selectedWarehouseId === 'ALL'
                ? 'bg-[#48F5C4] text-[#101828]'
                : 'text-slate-300 hover:text-white'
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
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {wh.city} ({wh.code})
            </button>
          ))}
        </div>
      )}

      {/* Icon-Led Big-Number KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#344861] rounded-xl p-5 sm:p-6 border border-[#455D7A] flex flex-col items-start text-start gap-3">
          <Clock className="w-7 h-7 text-[#48F5C4]" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-[#48F5C4]">
              {formatNumber(metrics.pendingApprovals)}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1.5">
              {t.dashboard.pendingApprovals}
            </p>
          </div>
        </div>

        <div className="bg-[#344861] rounded-xl p-5 sm:p-6 border border-[#455D7A] flex flex-col items-start text-start gap-3">
          <PackageCheck className="w-7 h-7 text-[#48F5C4]" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <p className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-[#48F5C4]">
                {formatNumber(metrics.activeLoans.length)}
              </p>
              {metrics.overdueLoans.length > 0 && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#48F5C4] bg-[#101828] px-2 py-0.5 rounded-md border border-[#455D7A] tabular-nums">
                  {formatNumber(metrics.overdueLoans.length)} {t.dashboard.overdue}
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1.5">
              {t.dashboard.activeOverdue}
            </p>
          </div>
        </div>

        <div className="bg-[#344861] rounded-xl p-5 sm:p-6 border border-[#455D7A] flex flex-col items-start text-start gap-3">
          <AlertCircle className="w-7 h-7 text-[#48F5C4]" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <p className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight text-[#48F5C4]">
              {formatNumber(metrics.lowStockItems.length)}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1.5">
              {t.dashboard.lowStock}
            </p>
          </div>
        </div>

        <div className="bg-[#344861] rounded-xl p-5 sm:p-6 border border-[#455D7A] flex flex-col items-start text-start gap-3">
          {metrics.hasEscalation ? (
            <ShieldAlert className="w-7 h-7 text-[#48F5C4]" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-7 h-7 text-[#48F5C4]" strokeWidth={1.5} aria-hidden="true" />
          )}
          <div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-[#48F5C4]">
              {metrics.hasEscalation ? t.dashboard.variance : t.dashboard.compliant}
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-1.5">
              {t.dashboard.auditStatus}
            </p>
          </div>
        </div>
      </div>

      {/* Primary Focal Widget (2/3) + Compact Stock Summary (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <section className="lg:col-span-2 bg-[#344861] rounded-xl p-5 sm:p-6 border border-[#455D7A]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#48F5C4]" />
              <h2 className="text-base font-semibold text-white">
                {t.dashboard.priorityExceptions}
              </h2>
            </div>
            <span className="text-xs text-slate-300">{branchLabel}</span>
          </div>

          <div className="space-y-3">
            {metrics.overdueLoans.map((loan) => {
              const code = whMap.get(loan.warehouse_id)?.code ?? 'BR';
              const firstItem = items.find((i) => i.id === loan.items[0]?.item_id);
              return (
                <div
                  key={loan.id}
                  className="rounded-lg bg-[#101828] border-l-4 border-red-400 px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="text-sm min-w-0">
                    <p className="font-medium text-white truncate">
                      <span className="text-red-300 font-semibold">[{code}] {t.dashboard.overdue}:</span>{' '}
                      {loan.items[0]?.quantity_issued ?? loan.items[0]?.quantity_requested}x{' '}
                      {firstItem?.name ?? 'Equipment'}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {loan.project_name} · {loan.borrower_name} · {loan.expected_return_date}
                    </p>
                  </div>
                  <Link
                    href="/loans"
                    className="touch-target inline-flex items-center gap-1 text-xs font-semibold text-[#48F5C4] hover:underline shrink-0"
                  >
                    <span>{t.dashboard.review}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}

            {metrics.damagedItems.map((item) => {
              const code = whMap.get(item.warehouse_id)?.code ?? 'BR';
              return (
                <div
                  key={item.id}
                  className="rounded-lg bg-[#101828] border-l-4 border-amber-400 px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="text-sm min-w-0">
                    <p className="font-medium text-white truncate">
                      <span className="text-amber-300 font-semibold">[{code}] {t.dashboard.condDamaged}:</span>{' '}
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {item.storage_location}
                    </p>
                  </div>
                  <Link
                    href="/catalog"
                    className="touch-target inline-flex items-center gap-1 text-xs font-semibold text-[#48F5C4] hover:underline shrink-0"
                  >
                    <span>{t.dashboard.view}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}

            {metrics.lowStockItems.map((item) => {
              const code = whMap.get(item.warehouse_id)?.code ?? 'BR';
              return (
                <div
                  key={`low-${item.id}`}
                  className="rounded-lg bg-[#101828] border-l-4 border-[#48F5C4] px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="text-sm min-w-0">
                    <p className="font-medium text-white truncate">
                      <span className="text-[#48F5C4] font-semibold">[{code}] {t.dashboard.lowStock}:</span>{' '}
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {item.quantity_available} / {item.min_threshold}
                    </p>
                  </div>
                  <Link
                    href="/catalog"
                    className="touch-target inline-flex items-center gap-1 text-xs font-semibold text-[#48F5C4] hover:underline shrink-0"
                  >
                    <span>{t.dashboard.catalog}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}

            {metrics.overdueLoans.length === 0 &&
              metrics.damagedItems.length === 0 &&
              metrics.lowStockItems.length === 0 && (
                <div className="rounded-lg bg-[#101828] px-4 py-8 text-center text-sm text-slate-300">
                  {t.dashboard.noExceptions} {branchLabel}.
                </div>
              )}
          </div>
        </section>

        {/* Secondary Summary Widget */}
        <section className="bg-[#344861] rounded-xl p-5 sm:p-6 border border-[#455D7A] space-y-5">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#48F5C4]" />
            <h2 className="text-base font-semibold text-white">{t.dashboard.stockHealth}</h2>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-200">{t.dashboard.consumables}</span>
                <span className="text-[#48F5C4] font-semibold">{metrics.pctConsumable}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#101828] overflow-hidden">
                <div
                  className="h-full bg-[#48F5C4] rounded-full"
                  style={{ width: `${metrics.pctConsumable}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-200">{t.dashboard.durableAssets}</span>
                <span className="text-sky-300 font-semibold">{metrics.pctDurable}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#101828] overflow-hidden">
                <div
                  className="h-full bg-sky-400 rounded-full"
                  style={{ width: `${metrics.pctDurable}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#455D7A] space-y-2.5">
            {[
              { label: t.dashboard.condNew, count: metrics.condCounts.new, color: 'bg-[#48F5C4]' },
              { label: t.dashboard.condUsedGood, count: metrics.condCounts.used_good, color: 'bg-sky-400' },
              { label: t.dashboard.condUsedFair, count: metrics.condCounts.used_fair, color: 'bg-amber-400' },
              { label: t.dashboard.condDamaged, count: metrics.condCounts.damaged, color: 'bg-red-400' },
            ].map((row) => {
              const pct = Math.round((row.count / metrics.totalItemsCount) * 100);
              return (
                <div key={row.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${row.color}`} />
                    <span className="text-slate-200">{row.label}</span>
                  </div>
                  <span className="text-slate-300 font-medium">
                    {row.count} ({pct}%)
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
