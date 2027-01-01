'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileDown,
  Package,
  ShieldAlert,
} from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';
import { exportOperationalCsv, triggerPdfBriefPrint } from '@/lib/export-utils';

export function OverviewDashboard() {
  const {
    user,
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
      ? 'All Branches (Consolidated)'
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

    const checkedOutUnits = loans
      .filter((l) => l.status === 'approved' || l.status === 'overdue' || l.status === 'returned')
      .reduce((acc, l) => acc + l.items.reduce((s, li) => s + li.quantity_issued, 0), 0);
    const returnedUnits = loans
      .filter((l) => l.status === 'returned')
      .reduce((acc, l) => acc + l.items.reduce((s, li) => s + li.quantity_issued, 0), 0);

    const latestAudit = audits[0];
    const hasEscalation = audits.some((a) =>
      a.items.some((ai) => ai.discrepancy !== 0)
    );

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
      checkedOutUnits,
      returnedUnits,
      netFieldRetention: Math.max(0, checkedOutUnits - returnedUnits),
      latestAudit,
      hasEscalation,
    };
  }, [items, loans, audits]);

  if (!user) return null;

  return (
    <div className="space-y-6">
      {/* Header & Single-Click Reporting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#48F5C4]">
            Educate Me Foundation — Programs Inventory
          </p>
          <h1 className="text-2xl font-bold text-white mt-0.5">
            {user.role === 'manager'
              ? 'Manager Executive Overview'
              : user.role === 'inventory_officer'
              ? 'Branch Operations Queue'
              : 'Staff Self-Service Portal'}
          </h1>
        </div>

        {(user.role === 'manager' || user.role === 'inventory_officer') && (
          <div className="flex flex-wrap items-center gap-2.5 no-print">
            <button
              type="button"
              onClick={() => exportOperationalCsv(branchLabel, items, loans, warehouses)}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#344861] hover:bg-[#344861]/80 border border-slate-600 px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#48F5C4]" />
              <span>Export Audit CSV</span>
            </button>
            <button
              type="button"
              onClick={triggerPdfBriefPrint}
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] px-3.5 py-2 text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Download PDF Brief</span>
            </button>
          </div>
        )}
      </div>

      {/* Manager Branch Filter / Switcher */}
      {user.role === 'manager' && (
        <div
          className="bg-[#344861] rounded-xl p-3 border border-slate-600/60 flex flex-wrap items-center gap-2 no-print"
          role="group"
          aria-label="Branch Filter"
        >
          <span className="text-xs font-semibold text-slate-300 px-2">BRANCH FILTER:</span>
          <button
            type="button"
            onClick={() => setSelectedWarehouseId('ALL')}
            className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              selectedWarehouseId === 'ALL'
                ? 'bg-[#48F5C4] text-[#101828]'
                : 'bg-[#101828] text-slate-300 hover:text-white'
            }`}
          >
            All Branches (Consolidated)
          </button>
          {warehouses.map((wh) => (
            <button
              key={wh.id}
              type="button"
              onClick={() => setSelectedWarehouseId(wh.id)}
              className={`touch-target px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedWarehouseId === wh.id
                  ? 'bg-[#48F5C4] text-[#101828]'
                  : 'bg-[#101828] text-slate-300 hover:text-white'
              }`}
            >
              {wh.city} ({wh.code})
            </button>
          ))}
        </div>
      )}

      {/* High-Level KPI Banner (4 Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#344861] rounded-xl p-5 border border-slate-600/50">
          <p className="text-xs font-medium text-slate-300">Pending Approvals</p>
          <p className="text-3xl font-bold text-[#48F5C4] mt-2">
            {String(metrics.pendingApprovals).padStart(2, '0')}
          </p>
          <p className="text-xs text-slate-400 mt-1">Requests awaiting officer review</p>
        </div>

        <div
          className={`rounded-xl p-5 border ${
            metrics.overdueLoans.length > 0
              ? 'bg-red-950/40 border-red-500/60'
              : 'bg-[#344861] border-slate-600/50'
          }`}
        >
          <p className="text-xs font-medium text-slate-200">Active & Overdue Checkouts</p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-3xl font-bold text-white">
              {String(metrics.activeLoans.length).padStart(2, '0')}
            </p>
            {metrics.overdueLoans.length > 0 && (
              <span className="text-xs font-semibold text-red-300 bg-red-900/60 px-2 py-0.5 rounded">
                {metrics.overdueLoans.length} OVERDUE
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 mt-1">Current field deployments</p>
        </div>

        <div className="bg-[#344861] rounded-xl p-5 border border-slate-600/50">
          <p className="text-xs font-medium text-slate-300">Stock Threshold Alerts</p>
          <p className="text-3xl font-bold text-amber-300 mt-2">
            {String(metrics.lowStockItems.length).padStart(2, '0')}
          </p>
          <p className="text-xs text-slate-400 mt-1">Items at or below safety balance</p>
        </div>

        <div className="bg-[#344861] rounded-xl p-5 border border-slate-600/50">
          <p className="text-xs font-medium text-slate-300">Audit Status</p>
          <div className="flex items-center gap-2 mt-2">
            {metrics.hasEscalation ? (
              <ShieldAlert className="w-6 h-6 text-red-400" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-[#48F5C4]" />
            )}
            <span className="text-lg font-bold text-white">
              {metrics.hasEscalation ? 'VARIANCE' : 'COMPLIANT'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {metrics.latestAudit
              ? `Last: ${metrics.latestAudit.audit_date} (${metrics.latestAudit.audit_period})`
              : 'Next scheduled: Last Friday'}
          </p>
        </div>
      </div>

      {/* Exception-First Queue */}
      <section className="bg-[#344861] rounded-xl p-5 border border-slate-600/50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#48F5C4]" />
            <h2 className="text-base font-semibold text-white">
              Exception Feed (Critical Items Requiring Attention)
            </h2>
          </div>
          <span className="text-xs text-slate-300">{branchLabel}</span>
        </div>

        <div className="space-y-2.5">
          {metrics.overdueLoans.map((loan) => {
            const code = whMap.get(loan.warehouse_id)?.code ?? 'BR';
            const firstItem = items.find((i) => i.id === loan.items[0]?.item_id);
            return (
              <div
                key={loan.id}
                className="rounded-lg bg-[#101828] border-l-4 border-red-400 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="text-sm">
                  <span className="font-semibold text-red-300">[{code}] Overdue:</span>{' '}
                  <span className="text-white font-medium">
                    {loan.items[0]?.quantity_issued ?? loan.items[0]?.quantity_requested}x{' '}
                    {firstItem?.name ?? 'Equipment'}
                  </span>{' '}
                  <span className="text-slate-300">
                    — Project: {loan.project_name} — Borrower: {loan.borrower_name} (Due:{' '}
                    {loan.expected_return_date})
                  </span>
                </div>
                <Link
                  href="/loans"
                  className="text-xs font-semibold text-[#48F5C4] hover:underline shrink-0 inline-flex items-center gap-1"
                >
                  <span>Inspect</span>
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
                className="rounded-lg bg-[#101828] border-l-4 border-amber-400 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="text-sm">
                  <span className="font-semibold text-amber-300">[{code}] Damaged / Zone Q:</span>{' '}
                  <span className="text-white font-medium">{item.name}</span>{' '}
                  <span className="text-slate-300">
                    — Location: {item.storage_location} — {item.item_guidelines ?? 'Awaiting repair/write-off'}
                  </span>
                </div>
                <Link
                  href="/catalog"
                  className="text-xs font-semibold text-[#48F5C4] hover:underline shrink-0 inline-flex items-center gap-1"
                >
                  <span>View Asset</span>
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
                className="rounded-lg bg-[#101828] border-l-4 border-[#48F5C4] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="text-sm">
                  <span className="font-semibold text-[#48F5C4]">[{code}] Stock Alert:</span>{' '}
                  <span className="text-white font-medium">{item.name}</span>{' '}
                  <span className="text-slate-300">
                    — {item.quantity_available} units remaining (Threshold: {item.min_threshold})
                  </span>
                </div>
                <Link
                  href="/catalog"
                  className="text-xs font-semibold text-[#48F5C4] hover:underline shrink-0 inline-flex items-center gap-1"
                >
                  <span>Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}

          {metrics.overdueLoans.length === 0 &&
            metrics.damagedItems.length === 0 &&
            metrics.lowStockItems.length === 0 && (
              <div className="rounded-lg bg-[#101828] px-4 py-6 text-center text-sm text-slate-300">
                All operations in <span className="text-white font-medium">{branchLabel}</span> are
                on track with zero active exceptions.
              </div>
            )}
        </div>
      </section>

      {/* Visual Metric Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-[#344861] rounded-xl p-5 border border-slate-600/50 space-y-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#48F5C4]" />
            <h2 className="text-base font-semibold text-white">Stock by Category</h2>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-200 font-medium">Consumables</span>
                <span className="text-[#48F5C4] font-semibold">{metrics.pctConsumable}%</span>
              </div>
              <div className="h-3 rounded-full bg-[#101828] overflow-hidden">
                <div
                  className="h-full bg-[#48F5C4] rounded-full"
                  style={{ width: `${metrics.pctConsumable}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-200 font-medium">Durable Assets</span>
                <span className="text-sky-300 font-semibold">{metrics.pctDurable}%</span>
              </div>
              <div className="h-3 rounded-full bg-[#101828] overflow-hidden">
                <div
                  className="h-full bg-sky-400 rounded-full"
                  style={{ width: `${metrics.pctDurable}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-600/50 grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#101828] rounded-lg p-2.5">
              <p className="text-[11px] text-slate-400">Checkouts</p>
              <p className="text-base font-bold text-white">{metrics.checkedOutUnits} units</p>
            </div>
            <div className="bg-[#101828] rounded-lg p-2.5">
              <p className="text-[11px] text-slate-400">Returns</p>
              <p className="text-base font-bold text-white">{metrics.returnedUnits} units</p>
            </div>
            <div className="bg-[#101828] rounded-lg p-2.5">
              <p className="text-[11px] text-slate-400">Net Field</p>
              <p className="text-base font-bold text-[#48F5C4]">
                {metrics.netFieldRetention} units
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[#344861] rounded-xl p-5 border border-slate-600/50 space-y-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#48F5C4]" />
            <h2 className="text-base font-semibold text-white">Condition Health Breakdown</h2>
          </div>

          <div className="space-y-3">
            {[
              { label: 'New', count: metrics.condCounts.new, color: 'bg-[#48F5C4]' },
              { label: 'Used Good', count: metrics.condCounts.used_good, color: 'bg-sky-400' },
              { label: 'Used Fair', count: metrics.condCounts.used_fair, color: 'bg-amber-400' },
              { label: 'Damaged (Zone Q)', count: metrics.condCounts.damaged, color: 'bg-red-400' },
            ].map((row) => {
              const pct = Math.round((row.count / metrics.totalItemsCount) * 100);
              return (
                <div key={row.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-200">{row.label}</span>
                    <span className="text-slate-300 font-medium">
                      {row.count} items ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#101828] overflow-hidden">
                    <div className={`h-full ${row.color} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
