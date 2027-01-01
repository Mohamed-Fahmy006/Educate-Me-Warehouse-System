'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { loginSchema, setEmployeePasswordSchema } from '@/lib/validation/schemas';
import { useInventory } from '@/context/InventoryContext';

export function LoginView() {
  const { loginWithSupabase, lookupPendingEmployee, setEmployeePassword, warehouses } =
    useInventory();

  const [mode, setMode] = useState<'signin' | 'setup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const pendingProfile = mode === 'setup' && email.includes('@') ? lookupPendingEmployee(email) : null;
  const pendingBranch = pendingProfile?.warehouse_id
    ? warehouses.find((w) => w.id === pendingProfile.warehouse_id)?.name
    : 'All Branches';

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid email or password.');
      return;
    }

    setSubmitting(true);
    const res = await loginWithSupabase(parsed.data.email, parsed.data.password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = setEmployeePasswordSchema.safeParse({ email, password, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check your email and password.');
      return;
    }

    setSubmitting(true);
    const res = await setEmployeePassword(parsed.data.email, parsed.data.password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#101828] px-4 py-8">
      <div className="w-full max-w-sm bg-[#344861] rounded-xl p-6 sm:p-7 border border-[#455D7A]">
        {/* Official Organization Logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="bg-white rounded-lg px-4 py-2.5 w-full flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/educate-me-logo.jpg"
              alt="Educate Me Foundation"
              className="h-9 w-auto object-contain"
            />
          </div>
          <h1 className="text-sm font-semibold text-white mt-4 tracking-tight">
            {mode === 'signin' ? 'Programs Inventory System' : 'Set Employee Password'}
          </h1>
        </div>

        <form
          onSubmit={mode === 'signin' ? handleSignIn : handleSetPassword}
          className="space-y-4"
          noValidate
        >
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-200 mb-1.5">
              Institutional Email
            </label>
            <input
              id="login-email"
              name="educate_me_email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="name@educateme.com"
              className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#48F5C4] transition-colors duration-150"
              required
            />
          </div>

          {mode === 'setup' && pendingProfile && !pendingProfile.password_set && (
            <div className="rounded-lg bg-[#101828] border border-[#48F5C4]/50 px-3.5 py-2.5 text-xs text-slate-200 space-y-0.5">
              <p className="font-semibold text-[#48F5C4]">{pendingProfile.full_name}</p>
              <p className="text-slate-300 capitalize">
                Role: {pendingProfile.role.replace('_', ' ')} · {pendingBranch}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-slate-200 mb-1.5"
            >
              {mode === 'signin' ? 'Password' : 'Create Password (min 8 chars)'}
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="educate_me_password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter password"
                className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3.5 py-2.5 pr-11 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#48F5C4] transition-colors duration-150"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="touch-target absolute right-0 top-0 h-full px-3 flex items-center justify-center text-slate-400 hover:text-[#48F5C4] transition-colors duration-150 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'setup' && (
            <div>
              <label
                htmlFor="confirm-password"
                className="block text-xs font-medium text-slate-200 mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="confirm-password"
                name="educate_me_confirm_password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Confirm password"
                className="touch-target w-full rounded-lg bg-[#101828] border border-[#455D7A] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#48F5C4] transition-colors duration-150"
                required
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-950 border border-red-400/60 px-3 py-2.5 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="touch-target w-full rounded-lg bg-[#48F5C4] text-[#101828] font-semibold text-sm py-2.5 px-4 hover:opacity-90 active:scale-[0.99] transition-all duration-150 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {mode === 'signin' ? <Lock className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
            <span>
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In'
                : 'Save Password & Sign In'}
            </span>
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#455D7A] text-center">
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === 'signin' ? 'setup' : 'signin'));
              setError(null);
              setPassword('');
              setConfirmPassword('');
            }}
            className="text-xs font-medium text-[#48F5C4] hover:underline cursor-pointer"
          >
            {mode === 'signin'
              ? 'First-time employee? Set your password'
              : 'Back to Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}
