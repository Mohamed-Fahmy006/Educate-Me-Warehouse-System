'use client';

import React, { useState } from 'react';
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
import { useInventory } from '@/context/InventoryContext';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, lang, setLang, t } = useInventory();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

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
    <div className="min-h-screen flex bg-[#101828] text-slate-50">
      {/* Collapsed-by-default Desktop Sidebar (Expands on Hover) */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-40 w-[72px] hover:w-64 group/nav bg-[#101828] border-[#344861] transition-[width] duration-200 ease-out overflow-hidden no-print ${
          isRtl ? 'lg:right-0 border-l' : 'lg:left-0 border-r'
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0 px-3 py-5">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-1.5 pb-5 border-b border-[#344861] min-h-[48px]">
            <div className="w-10 h-10 rounded-lg bg-[#344861] flex items-center justify-center shrink-0">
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
                  className={`touch-target flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#344861] text-[#48F5C4]'
                      : 'text-slate-300 hover:bg-[#344861]/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Footer: AR/EN Toggle, User Info, Sign Out */}
          <div className="pt-4 border-t border-[#344861] space-y-2">
            {/* AR / EN Language Switcher */}
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              title={lang === 'en' ? 'Switch to Arabic' : 'Switch to English'}
              className="touch-target w-full flex items-center gap-3.5 px-3 py-2 rounded-lg bg-[#101828] border border-[#344861] hover:border-[#48F5C4]/60 text-xs font-semibold text-slate-200 transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              <Languages className="w-5 h-5 shrink-0 text-[#48F5C4]" />
              <span className="opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150 flex items-center gap-1.5">
                <span className={lang === 'en' ? 'text-[#48F5C4]' : 'text-slate-400'}>EN</span>
                <span className="text-slate-500">/</span>
                <span className={lang === 'ar' ? 'text-[#48F5C4]' : 'text-slate-400'}>AR</span>
              </span>
            </button>

            <div className="px-2 opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150 whitespace-nowrap overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">{user.full_name}</p>
              <p className="text-[11px] text-[#48F5C4]">{roleLabel}</p>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              title={t.signOut}
              className="touch-target w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg bg-[#344861] hover:bg-[#344861]/80 text-slate-200 hover:text-white text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span className="opacity-0 group-hover/nav:opacity-100 transition-opacity duration-150">
                {t.signOut}
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header & Drawer */}
      <div className={`flex-1 flex flex-col min-w-0 ${isRtl ? 'lg:pr-[72px]' : 'lg:pl-[72px]'}`}>
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#101828] border-b border-[#344861] no-print">
          <div className="flex items-center gap-2.5">
            <EducateMeMark className="w-6 h-6" />
            <span className="font-semibold text-sm text-white">Educate Me</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="touch-target px-2.5 rounded-lg bg-[#344861] text-xs font-semibold text-[#48F5C4] cursor-pointer"
            >
              {lang === 'en' ? 'AR' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="touch-target flex items-center justify-center rounded-lg bg-[#344861] text-white"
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
              className="w-64 h-full bg-[#101828] border-r border-[#344861] p-4 flex flex-col drawer-transition"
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
                        isActive ? 'bg-[#344861] text-[#48F5C4]' : 'text-slate-300'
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
                className="touch-target w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#344861] text-white text-sm font-medium"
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
