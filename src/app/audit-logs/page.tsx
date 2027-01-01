'use client';

import React from 'react';
import { History } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';

export default function AuditLogsPage() {
  const { user, t, auditLogs } = useInventory();

  if (!user) return <LoginView />;
  if (user.role === 'staff') {
    return (
      <AppShell>
        <div className="bg-[#344861] rounded-xl p-6 border border-[#455D7A] text-sm text-slate-200">
          {t.logs.restricted}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <History className="w-6 h-6 text-[#48F5C4]" />
            <span>{t.logs.title}</span>
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">{t.logs.subtitle}</p>
        </div>

        <div className="bg-[#344861] rounded-xl border border-[#455D7A] overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#101828] text-slate-300 uppercase">
              <tr>
                <th className="px-4 py-3 text-start">{t.logs.timestamp}</th>
                <th className="px-4 py-3 text-start">{t.logs.actor}</th>
                <th className="px-4 py-3 text-start">{t.logs.action}</th>
                <th className="px-4 py-3 text-start">{t.logs.entity}</th>
                <th className="px-4 py-3 text-start">{t.logs.details}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#455D7A]/60">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#101828]/40">
                  <td className="px-4 py-3 text-slate-300 whitespace-nowrap" dir="ltr">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-white font-medium">
                    {log.actor_name ?? log.actor_id ?? 'System'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded bg-[#101828] text-[#48F5C4] font-semibold">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{log.entity_type}</td>
                  <td className="px-4 py-3 text-slate-300 font-mono text-[11px] max-w-md truncate" dir="ltr">
                    {JSON.stringify(log.metadata)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
