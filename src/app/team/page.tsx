'use client';

import React, { useState } from 'react';
import { Plus, UserCheck, UserX, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { LoginView } from '@/components/LoginView';
import { useInventory } from '@/context/InventoryContext';
import { registerEmployeeSchema } from '@/lib/validation/schemas';
import type { UserRole } from '@/types/database';

export default function TeamPage() {
  const { user, t, employees, warehouses, registerEmployee, updateEmployee } = useInventory();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('staff');
  const [warehouseId, setWarehouseId] = useState<string>(warehouses[0]?.id ?? '');
  const [department, setDepartment] = useState('Programs');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!user) return <LoginView />;

  if (user.role !== 'manager') {
    return (
      <AppShell>
        <div className="bg-[#344861]/70 rounded-xl p-6 border border-white/[0.06] text-sm text-[#CBD5E1]">
          {t.team.restricted}
        </div>
      </AppShell>
    );
  }

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = registerEmployeeSchema.safeParse({
      full_name: fullName,
      email,
      role,
      warehouse_id: role === 'manager' ? null : warehouseId || null,
      department,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid employee details.');
      return;
    }

    const res = registerEmployee(parsed.data);
    if (!res.ok) {
      setError(res.error ?? 'Could not register employee.');
      return;
    }

    setSuccess(`${parsed.data.full_name} — ${parsed.data.email}`);
    setFullName('');
    setEmail('');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Users className="w-6 h-6 text-[#48F5C4]" strokeWidth={1.75} />
          <h1 className="text-xl sm:text-2xl font-bold text-[#F1F5F9] tracking-tight">
            {t.team.title}
          </h1>
        </div>

        {/* Register Employee Form */}
        <form
          onSubmit={handleRegister}
          className="bg-[#344861]/70 rounded-xl p-5 sm:p-6 border border-white/[0.06] space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#F1F5F9]">{t.team.registerTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">{t.team.fullName}</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.team.fullNamePlaceholder}
                className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">{t.team.email}</label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@educateme.com"
                className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">{t.team.assignedRole}</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9]"
              >
                <option value="staff">{t.roles.staff}</option>
                <option value="inventory_officer">{t.roles.inventory_officer}</option>
                <option value="manager">{t.roles.manager}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#CBD5E1] mb-1">{t.team.assignedBranch}</label>
              <select
                disabled={role === 'manager'}
                value={role === 'manager' ? '' : warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="touch-target w-full rounded-lg bg-[#101828] border border-white/[0.06] px-3 py-2 text-sm text-[#F1F5F9] disabled:opacity-50"
              >
                {role === 'manager' ? (
                  <option value="">{t.team.allBranchesGlobal}</option>
                ) : (
                  warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.city} ({w.code})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <input type="hidden" value={department} onChange={(e) => setDepartment(e.target.value)} />

          {error && (
            <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg bg-[#101828] border border-[#48F5C4]/40 px-3 py-2 text-xs text-[#48F5C4]">
              {success}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="touch-target inline-flex items-center gap-2 rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-xs px-4 py-2.5 hover:opacity-90 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.team.registerBtn}</span>
            </button>
          </div>
        </form>

        {/* Employee Directory */}
        <div className="bg-[#344861]/70 rounded-xl border border-white/[0.06] overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#101828]/90 text-[#94A3B8] uppercase">
              <tr>
                <th className="px-4 py-3 text-start">{t.team.employee}</th>
                <th className="px-4 py-3 text-start">{t.team.email}</th>
                <th className="px-4 py-3 text-start">{t.team.role}</th>
                <th className="px-4 py-3 text-start">{t.team.branch}</th>
                <th className="px-4 py-3 text-start">{t.team.passwordStatus}</th>
                <th className="px-4 py-3 text-end">{t.team.access}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {employees.map((emp) => {
                const isSelf = emp.id === user.id;
                return (
                  <tr key={emp.id} className="hover:bg-[#344861]/40 transition-colors">
                    <td className="px-4 py-3 font-medium text-[#F1F5F9]">{emp.full_name}</td>
                    <td className="px-4 py-3 text-[#CBD5E1]" dir="ltr">
                      {emp.email}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={isSelf}
                        value={emp.role}
                        onChange={(e) =>
                          updateEmployee(emp.id, {
                            role: e.target.value as UserRole,
                            warehouse_id:
                              e.target.value === 'manager'
                                ? null
                                : (emp.warehouse_id ?? warehouses[0]?.id ?? null),
                          })
                        }
                        className="touch-target rounded-lg bg-[#101828] border border-white/[0.06] px-2.5 py-1.5 text-xs text-[#F1F5F9] disabled:opacity-60"
                      >
                        <option value="staff">{t.roles.staff}</option>
                        <option value="inventory_officer">{t.roles.inventory_officer}</option>
                        <option value="manager">{t.roles.manager}</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {emp.role === 'manager' ? (
                        <span className="text-[#94A3B8]">{t.dashboard.allBranches}</span>
                      ) : (
                        <select
                          value={emp.warehouse_id ?? ''}
                          onChange={(e) =>
                            updateEmployee(emp.id, { warehouse_id: e.target.value })
                          }
                          className="touch-target rounded-lg bg-[#101828] border border-white/[0.06] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
                        >
                          {warehouses.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.code} ({w.city})
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          emp.password_set
                            ? 'bg-[#101828] text-[#48F5C4] border border-[#48F5C4]/30'
                            : 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {emp.password_set ? t.team.active : t.team.pendingSetup}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end">
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => updateEmployee(emp.id, { is_active: !emp.is_active })}
                          title={emp.is_active ? t.team.enabled : t.team.disabled}
                          aria-label={emp.is_active ? t.team.enabled : t.team.disabled}
                          className={`icon-action rounded-lg border border-white/[0.06] cursor-pointer ${
                            emp.is_active
                              ? 'bg-[#101828]/80 text-[#48F5C4]'
                              : 'bg-rose-950/60 text-rose-300'
                          }`}
                        >
                          {emp.is_active ? (
                            <UserCheck className="w-4 h-4" />
                          ) : (
                            <UserX className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
