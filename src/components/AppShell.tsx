'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Boxes,
  ClipboardCheck,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ShieldCheck,
  Warehouse as WarehouseIcon,
  X,
} from 'lucide-react';
import { useInventory } from '@/context/InventoryContext';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard, roles: ['manager', 'inventory_officer', 'staff'] },
  { href: '/catalog', label: 'Catalog', icon: Boxes, roles: ['manager', 'inventory_officer', 'staff'] },
  { href: '/loans', label: 'Loans & Returns', icon: PackageCheck, roles: ['manager', 'inventory_officer', 'staff'] },
  { href: '/audits', label: 'Inventory Audits', icon: ClipboardCheck, roles: ['manager', 'inventory_officer'] },
  { href: '/guidelines', label: 'Facility SOPs', icon: FileText, roles: ['manager', 'inventory_officer', 'staff'] },
  { href: '/audit-logs', label: 'Compliance Logs', icon: History, roles: ['manager', 'inventory_officer'] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, warehouses, selectedWarehouseId, logout, isDemoMode } = useInventory();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return <>{children}</>;

  const assignedWarehouse = warehouses.find((w) => w.id === user.warehouse_id);
  const activeWarehouse =
    selectedWarehouseId === 'ALL'
      ? 'All Branches (Consolidated)'
      : warehouses.find((w) => w.id === selectedWarehouseId)?.name ?? 'Branch';

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const roleBadge =
    user.role === 'manager'
      ? 'Programs Manager'
      : user.role === 'inventory_officer'
      ? 'Inventory Officer'
      : 'Programs Staff';

  return (
    <div className="min-h-screen flex bg-[#101828] text-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#101828] border-r border-[#344861] no-print">
        <div className="flex flex-col flex-1 min-h-0 px-4 py-5">
          <div className="flex items-center gap-3 px-2 pb-5 border-b border-[#344861]">
            <div className="w-10 h-10 rounded-lg bg-[#344861] border border-[#48F5C4]/40 flex items-center justify-center text-[#48F5C4]">
              <WarehouseIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-white truncate">
                Educate Me
              </p>
              <p className="text-xs text-[#48F5C4] truncate">Programs Inventory</p>
            </div>
          </div>

          <nav className="mt-5 flex-1 space-y-1.5" aria-label="Primary Navigation">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`touch-target flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-100 ${
                    isActive
                      ? 'bg-[#344861] text-[#48F5C4] border-l-2 border-[#48F5C4]'
                      : 'text-slate-300 hover:bg-[#344861]/60 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-[#344861] space-y-3">
            {isDemoMode && (
              <div className="px-3 py-2 rounded-lg bg-[#344861]/70 border border-[#48F5C4]/30 text-xs text-slate-200 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#48F5C4] shrink-0" />
                <span>Local Demo Mode (RBAC Active)</span>
              </div>
            )}
            <div className="px-2">
              <p className="text-xs font-semibold text-white truncate">{user.full_name}</p>
              <p className="text-xs text-[#48F5C4]">{roleBadge}</p>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                {user.role === 'manager'
                  ? `Scope: ${activeWarehouse}`
                  : `Branch: ${assignedWarehouse?.name ?? 'Assigned'}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="touch-target w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#344861] hover:bg-[#344861]/80 text-slate-200 hover:text-white text-sm font-medium transition-colors duration-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#101828] border-b border-[#344861] no-print">
          <div className="flex items-center gap-2.5">
            <WarehouseIcon className="w-5 h-5 text-[#48F5C4]" />
            <span className="font-semibold text-sm text-white">Educate Me Inventory</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="touch-target flex items-center justify-center rounded-lg bg-[#344861] text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/60 no-print" onClick={() => setMobileOpen(false)}>
            <div
              className="w-64 h-full bg-[#101828] border-r border-[#344861] p-4 flex flex-col drawer-transition"
              onClick={(e) => e.stopPropagation()}
            >
              <nav className="space-y-1.5 flex-1 mt-2">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`touch-target flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-[#344861] text-[#48F5C4]' : 'text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={() => logout()}
                className="touch-target w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#344861] text-white text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
