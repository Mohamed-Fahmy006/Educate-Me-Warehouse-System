'use client';

import React, { useState } from 'react';
import { Code2, History } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BranchPill } from '@/components/BranchPill';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';

export default function AuditLogsPage() {
  const { user, t, auditLogs } = useInventory();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!user) return <LoginView />;
  if (user.role === 'staff') {
    return (
      <AppShell>
        <div className="bg-[#344861]/70 rounded-xl p-6 border border-white/[0.06] text-sm text-[#CBD5E1]">
          {t.logs.restricted}
        </div>
      </AppShell>
    );
  }

  const renderMetadataChips = (meta: Record<string, unknown>) => {
    const f = t.logs.fields;
    const chips: { key: string; label: string; value: string; isBranch?: boolean; isNum?: boolean }[] = [];

    if (typeof meta.warehouse === 'string') {
      chips.push({ key: 'warehouse', label: f.warehouse, value: meta.warehouse, isBranch: true });
    }
    if (typeof meta.item === 'string') {
      chips.push({ key: 'item', label: f.item, value: meta.item });
    }
    if (typeof meta.name === 'string') {
      chips.push({ key: 'name', label: f.name, value: meta.name });
    }
    if (typeof meta.project === 'string') {
      chips.push({ key: 'project', label: f.project, value: meta.project });
    }
    if (typeof meta.borrower === 'string') {
      chips.push({ key: 'borrower', label: f.borrower, value: meta.borrower });
    }
    if (typeof meta.qty === 'number') {
      chips.push({ key: 'qty', label: f.qty, value: String(meta.qty), isNum: true });
    }
    if (typeof meta.period === 'string') {
      chips.push({ key: 'period', label: f.period, value: meta.period, isNum: true });
    }
    if (typeof meta.variance === 'number') {
      chips.push({ key: 'variance', label: f.variance, value: String(meta.variance), isNum: true });
    }
    if (typeof meta.reason === 'string') {
      chips.push({ key: 'reason', label: f.reason, value: meta.reason });
    }
    if (typeof meta.moved_to === 'string') {
      chips.push({ key: 'moved_to', label: f.movedTo, value: meta.moved_to, isNum: true });
    }
    if (typeof meta.email === 'string') {
      chips.push({ key: 'email', label: f.email, value: meta.email, isNum: true });
    }
    if (typeof meta.role === 'string') {
      chips.push({ key: 'role', label: f.role, value: meta.role });
    }
    if (typeof meta.title === 'string') {
      chips.push({ key: 'title', label: f.title, value: meta.title });
    }
    if (typeof meta.scope === 'string') {
      chips.push({ key: 'scope', label: f.scope, value: meta.scope });
    }
    if (typeof meta.lines === 'number') {
      chips.push({ key: 'lines', label: f.lines, value: String(meta.lines), isNum: true });
    }
    if (Array.isArray(meta.inspections)) {
      chips.push({
        key: 'inspections',
        label: f.inspections,
        value: String(meta.inspections.length),
        isNum: true,
      });
    }
    if (Array.isArray(meta.escalations) && meta.escalations.length > 0) {
      chips.push({
        key: 'escalations',
        label: f.escalations,
        value: String(meta.escalations.length),
        isNum: true,
      });
    }

    if (chips.length === 0) {
      return <span className="text-[#94A3B8]">—</span>;
    }

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {chips.map((c) =>
          c.isBranch ? (
            <BranchPill key={c.key} code={c.value} compact />
          ) : (
            <span
              key={c.key}
              className="inline-flex items-center gap-1 rounded-md bg-[#101828]/80 border border-white/[0.06] px-2 py-0.5 text-[11px] text-[#CBD5E1]"
            >
              <span className="text-[#94A3B8]">{c.label}:</span>
              <span className={`font-medium text-[#F1F5F9] ${c.isNum ? 'tabular-nums' : ''}`} dir={c.isNum ? 'ltr' : undefined}>
                {c.value}
              </span>
            </span>
          )
        )}
      </div>
    );
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#F1F5F9] flex items-center gap-2 tracking-tight">
            <History className="w-6 h-6 text-[#48F5C4]" strokeWidth={1.75} />
            <span>{t.logs.title}</span>
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">{t.logs.subtitle}</p>
        </div>

        {auditLogs.length === 0 ? (
          <div className="bg-[#344861]/70 rounded-xl border border-white/[0.06] p-10 text-center flex flex-col items-center gap-3">
            <History className="w-8 h-8 text-[#94A3B8]" strokeWidth={1.5} />
            <p className="text-sm font-medium text-[#CBD5E1]">{t.logs.emptyTitle}</p>
          </div>
        ) : (
          <div className="bg-[#344861]/70 rounded-xl border border-white/[0.06] overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-[#101828]/90 text-[#94A3B8] uppercase">
                <tr>
                  <th className="px-4 py-3 text-start">{t.logs.timestamp}</th>
                  <th className="px-4 py-3 text-start">{t.logs.actor}</th>
                  <th className="px-4 py-3 text-start">{t.logs.action}</th>
                  <th className="px-4 py-3 text-start">{t.logs.entity}</th>
                  <th className="px-4 py-3 text-start">{t.logs.details}</th>
                  <th className="px-4 py-3 text-end">{t.logs.rawJson}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {auditLogs.map((log) => {
                  const isExpanded = expandedId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-[#344861]/40 transition-colors">
                        <td className="px-4 py-3 text-[#94A3B8] whitespace-nowrap tabular-nums" dir="ltr">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-[#F1F5F9] font-medium whitespace-nowrap">
                          {log.actor_name ?? log.actor_id ?? 'System'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-[#101828]/90 border border-white/[0.06] text-[#48F5C4] font-semibold">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#CBD5E1] whitespace-nowrap">
                          {log.entity_type}
                        </td>
                        <td className="px-4 py-3">{renderMetadataChips(log.metadata)}</td>
                        <td className="px-4 py-3 text-end">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : log.id)}
                            title={isExpanded ? t.logs.hideJson : t.logs.rawJson}
                            aria-label={isExpanded ? t.logs.hideJson : t.logs.rawJson}
                            className={`icon-action rounded-lg border border-white/[0.06] cursor-pointer ${
                              isExpanded
                                ? 'bg-[#48F5C4] text-[#101828]'
                                : 'bg-[#101828]/80 text-[#CBD5E1] hover:text-[#48F5C4]'
                            }`}
                          >
                            <Code2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-[#101828]/80">
                          <td colSpan={6} className="px-4 py-3">
                            <pre
                              dir="ltr"
                              className="text-[11px] font-mono text-[#CBD5E1] overflow-x-auto p-3 rounded-lg bg-[#101828] border border-white/[0.06]"
                            >
                              {JSON.stringify(log.metadata, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
