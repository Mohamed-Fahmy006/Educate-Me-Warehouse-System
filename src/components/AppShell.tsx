'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Boxes,
  ClipboardCheck,
  FileText,
  History,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Users,
  X,
} from 'lucide-react';
import { EducateMeMark } from '@/components/BrandMark';
import { BranchPill } from '@/components/BranchPill';
import { useInventory } from '@/context/InventoryContext';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, lang, setLang, t, warehouses, selectedWarehouseId } = useInventory();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeBranch = useMemo(() => {
    if (selectedWarehouseId === 'ALL') {
      return { code: 'ALL', label: t.dashboard.allBranches };
    }
    const found = warehouses.find((w) => w.id === selectedWarehouseId);
    return found ? { code: found.code, label: found.city } : { code: 'ALL', label: t.dashboard.allBranches };
  }, [selectedWarehouseId, warehouses, t.dashboard.allBranches]);

  if (!user) return <>{children}</>;

  const navItems = [
    { href: '/', label: t.nav.dashboard, icon: LayoutDashboard, roles: ['manager', 'inventory_officer', 'staff'] },
    { href: '/catalog', label: t.nav.catalog, icon: Boxes, roles: ['manager', 'inventory_officer', 'staff'] },
    { href: '/loans', label: t.nav.loans, icon: PackageCheck, roles: ['manager', 'inventory_officer', 'staff'] },
    { href: '/audits', label: t.nav.audits, icon: ClipboardCheck, roles: ['manager', 'inventory_officer'] },
    { href: '/guidelines', label: t.nav.guidelines, icon: FileText, roles: ['manager', 'inventory_officer', 'staff'] },
    { href: '/audit-logs', label: t.nav.logs, icon: History, roles: ['manager', 'inventory_officer'] },
    { href: '/team', label: t.nav.team, icon: Users, roles: ['manager'] },
  ];

  const visibleNav = navItems.filter((item) => item.roles.includes(user.role));
  const roleLabel = t.roles[user.role];
  const isRtl = lang === 'ar';

  return (
    <div className="min-h-screen flex bg-[#101828] text-[#F1F5F9]">
      {/* Collapsed-by-default Desktop Sidebar (Expands on Hover) */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-40 w-[72px] hover:w-64 group/nav bg-[#101828] border-white/[0.06] transition-[width] duration-200 ease-out overflow-hidden no-print ${
          isRtl ? 'lg:right-0 border-l' : 'lg:left-0 border-r'
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0 px-3 py-5">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-1.5 pb-5 border-b border-white/[0.06] min-h-[48px]">
            <div className="w-10 h-10 rounded-lg bg-[#344861]/70 border border-white/[0.06] flex items-center justify-center shrink-0">
              <EducateMeMark className="w-6 h-6" />
            </div>
            <div className="opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150 whitespace-nowrap overflow-hidden">
              <div className="bg-white rounded-md px-2 py-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/educate-me-logo.jpg"
                  alt="Educate Me Foundation"
                  className="h-5 w-auto object-contain"
                />
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="mt-5 flex-1 space-y-1.5" aria-label="Primary Navigation">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`touch-target flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#48F5C4] ${
                    isActive
                      ? 'bg-[#344861]/80 text-[#48F5C4]'
                      : 'text-[#CBD5E1] hover:bg-[#344861]/50 hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" strokeWidth={1.75} />
                  <span className="opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Footer: AR/EN Toggle, User Info, Sign Out */}
          <div className="pt-4 border-t border-white/[0.06] space-y-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              title={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
              aria-label={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
              className="touch-target w-full flex items-center gap-3.5 px-3 py-2 rounded-lg bg-[#344861]/40 border border-white/[0.06] hover:border-[#48F5C4]/50 text-xs font-semibold text-[#CBD5E1] transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              <Languages className="w-5 h-5 shrink-0 text-[#48F5C4]" strokeWidth={1.75} />
              <span className="opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150 flex items-center gap-1.5">
                <span className={lang === 'en' ? 'text-[#48F5C4]' : 'text-[#94A3B8]'}>EN</span>
                <span className="text-[#94A3B8]">/</span>
                <span className={lang === 'ar' ? 'text-[#48F5C4]' : 'text-[#94A3B8]'}>AR</span>
              </span>
            </button>

            <div className="px-2 opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150 whitespace-nowrap overflow-hidden">
              <p className="text-xs font-semibold text-[#F1F5F9] truncate">{user.full_name}</p>
              <p className="text-[11px] text-[#48F5C4]">{roleLabel}</p>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              title={t.signOut}
              aria-label={t.signOut}
              className="touch-target w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg bg-[#344861]/70 hover:bg-[#344861] border border-white/[0.06] text-[#CBD5E1] hover:text-[#F1F5F9] text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-5 h-5 shrink-0" strokeWidth={1.75} />
              <span className="opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150">
                {t.signOut}
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className={`flex-1 flex flex-col min-w-0 ${isRtl ? 'lg:pr-[72px]' : 'lg:pl-[72px]'}`}>
        {/* Persistent Top Context Bar (Desktop) */}
        <div className="hidden lg:flex items-center justify-between px-8 py-3 border-b border-white/[0.06] bg-[#101828] no-print">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[#94A3B8]">{t.branchContext}:</span>
            <BranchPill code={activeBranch.code} label={activeBranch.label} />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#CBD5E1]">{user.full_name}</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#344861]/70 border border-white/[0.06] text-[#48F5C4]">
              {roleLabel}
            </span>
          </div>
        </div>

        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#101828] border-b border-white/[0.06] no-print">
          <div className="flex items-center gap-2.5">
            <EducateMeMark className="w-6 h-6" />
            <BranchPill code={activeBranch.code} compact />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              aria-label="Toggle language"
              className="icon-action px-2.5 rounded-lg bg-[#344861]/70 border border-white/[0.06] text-xs font-semibold text-[#48F5C4] cursor-pointer"
            >
              {lang === 'en' ? 'AR' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="icon-action rounded-lg bg-[#344861]/70 border border-white/[0.06] text-[#F1F5F9]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/60 no-print"
            onClick={() => setMobileOpen(false)}
          >
            <div
              className="w-64 h-full bg-[#101828] border-r border-white/[0.06] p-4 flex flex-col drawer-transition"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-white rounded-lg px-3 py-2 mb-4 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/educate-me-logo.jpg"
                  alt="Educate Me Foundation"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <nav className="space-y-1.5 flex-1">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`touch-target flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-[#344861]/80 text-[#48F5C4]' : 'text-[#CBD5E1]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={() => logout()}
                className="touch-target w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#344861]/70 border border-white/[0.06] text-[#F1F5F9] text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.signOut}</span>
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-5 sm:p-7 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
