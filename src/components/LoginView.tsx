'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, Warehouse as WarehouseIcon } from 'lucide-react';
import { DEMO_USERS, WAREHOUSES } from '@/lib/demo-data';
import { loginSchema } from '@/lib/validation/schemas';
import { useInventory } from '@/context/InventoryContext';

export function LoginView() {
  const { isDemoMode, loginDemo, loginWithSupabase } = useInventory();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials format.');
      return;
    }

    setSubmitting(true);
    const res = await loginWithSupabase(email, password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#101828] px-4 py-10">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Institutional Branding & Login Form */}
        <div className="bg-[#344861] rounded-2xl p-6 sm:p-8 border border-slate-600/50 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-[#101828] border border-[#48F5C4]/50 flex items-center justify-center text-[#48F5C4]">
              <WarehouseIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Educate Me Foundation</h1>
              <p className="text-xs text-[#48F5C4]">Programs Inventory Management System</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-200 mb-1.5">
                Institutional Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@EducateMe.com"
                className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#48F5C4]"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-slate-200 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 10 chars, upper, lower, number, symbol"
                  className="touch-target w-full rounded-lg bg-[#101828] border border-slate-600 px-3.5 py-2.5 pr-11 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#48F5C4]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="touch-target absolute right-0 top-0 h-full px-3 flex items-center justify-center text-slate-400 hover:text-[#48F5C4] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-950/60 border border-red-400/50 px-3.5 py-2.5 text-xs text-red-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="touch-target w-full rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-sm py-2.5 px-4 hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>

          <p className="mt-5 text-[11px] text-slate-300 leading-relaxed">
            Zero Credential Exposure: Passwords are never stored in application tables or client
            storage. Supabase Auth handles Argon2id/bcrypt hashing inside{' '}
            <code className="text-[#48F5C4]">auth.users</code>.
          </p>
        </div>

        {/* Right: Multi-Branch Dev/Staging Role Switcher (Demo Mode) */}
        <div className="bg-[#344861]/70 rounded-2xl p-6 sm:p-8 border border-slate-600/50 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#48F5C4] text-xs font-semibold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>{isDemoMode ? 'Local Demo / Staging Access' : 'Configured Accounts'}</span>
            </div>
            <h2 className="text-base font-semibold text-white mb-1">
              3-Tier RBAC & Multi-Branch Preview
            </h2>
            <p className="text-xs text-slate-300 mb-4">
              {isDemoMode
                ? 'Select a role below to preview branch-isolated RBAC across Aswan (ASW), Cairo – Maadi (CAI-MD), and Damietta (DMT) without exposing credentials.'
                : 'Supabase is connected. Sign in with your provisioned Supabase Auth credentials.'}
            </p>

            <div className="space-y-2.5">
              {DEMO_USERS.map((account) => {
                const wh = WAREHOUSES.find((w) => w.id === account.warehouse_id);
                return (
                  <button
                    key={account.id}
                    type="button"
                    disabled={!isDemoMode}
                    onClick={() => loginDemo(account.email)}
                    className="touch-target w-full text-left rounded-xl bg-[#101828] hover:bg-[#101828]/80 border border-slate-700 hover:border-[#48F5C4]/60 px-4 py-3 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white">{account.full_name}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#344861] text-[#48F5C4]">
                        {wh ? wh.code : 'ALL BRANCHES'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{account.email}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-600/50 text-[11px] text-slate-300">
            Initial Launch: <span className="text-white font-medium">Aswan (ASW)</span> ·
            Integrated Branches: <span className="text-white font-medium">Maadi (CAI-MD)</span>,{' '}
            <span className="text-white font-medium">Damietta (DMT)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
