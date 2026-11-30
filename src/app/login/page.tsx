"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Loader2,
} from 'lucide-react';
import { useCrm } from '@/context/CrmContext';

export default function LoginPage() {
  const router = useRouter();
  const { staffList, setCurrentUser, showBackendNotice } = useCrm();

  const [email, setEmail] = useState('nihal@company.com');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<'signin' | 'admin' | 'staff' | null>(null);

  const DEMO_ACCOUNTS = [
    { label: 'Admin (Nihal)', email: 'nihal@company.com', password: 'admin123', role: 'Admin' as const },
    { label: 'Staff 1 (Anu Sree)', email: 'anu@company.com', password: 'staff123', role: 'Staff' as const },
    { label: 'Staff 2 (Rahul Kumar)', email: 'rahul@company.com', password: 'staff123', role: 'Staff' as const },
  ];

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingAction) return;
    setAuthError(null);
    setPendingAction('signin');

    const normalizedEmail = email.trim().toLowerCase();
    const matchedAccount = DEMO_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === normalizedEmail && acc.password === password
    );

    setTimeout(() => {
      if (!matchedAccount) {
        setAuthError('Invalid email or password. Use one of the demo credentials below.');
        setPendingAction(null);
        return;
      }

      const user =
        staffList.find((s) => s.email.toLowerCase() === normalizedEmail) ||
        staffList.find((s) => s.role === matchedAccount.role) ||
        staffList[0];

      setCurrentUser(user);
      if (user.role === 'Admin') {
        router.push('/dashboard');
      } else {
        router.push('/staff/dashboard');
      }
    }, 420);
  };

  const handleQuickDemo = (role: 'Admin' | 'Staff') => {
    if (pendingAction) return;
    setPendingAction(role === 'Admin' ? 'admin' : 'staff');
    setTimeout(() => {
      const user = staffList.find((s) => s.role === role) || staffList[0];
      setCurrentUser(user);
      if (role === 'Admin') {
        router.push('/dashboard');
      } else {
        router.push('/staff/dashboard');
      }
    }, 420);
  };

  return (
    <div className="min-h-screen min-h-[100dvh] w-full max-w-full flex flex-col md:flex-row bg-[#FAFAFD] text-[#17182D] overflow-x-hidden overflow-y-auto">
      {/* ========================================================= */}
      {/* LEFT BRAND PANEL: DEEP NAVY (#0D102B)                     */}
      {/* Hidden on mobile, visible on tablet (38%) and desktop (45%) */}
      {/* ========================================================= */}
      <aside
        aria-label="Brand showcase"
        className="hidden md:flex md:w-[38%] lg:w-[42%] xl:w-[45%] bg-[#0D102B] text-white flex-col justify-between p-6 md:p-8 lg:p-12 xl:p-14 relative overflow-hidden select-none animate-brand-panel"
      >
        {/* Soft, slow-moving purple ambient radial glows */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-24 w-80 lg:w-96 h-80 lg:h-96 bg-[#743CF5]/25 rounded-full blur-3xl pointer-events-none animate-glow-drift-1"
        />
        <div
          aria-hidden="true"
          className="absolute top-1/2 -right-28 lg:-right-32 w-72 lg:w-80 h-72 lg:h-80 bg-[#9254F7]/15 rounded-full blur-3xl pointer-events-none animate-glow-drift-2"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-12 w-72 lg:w-80 h-72 lg:h-80 bg-[#743CF5]/20 rounded-full blur-3xl pointer-events-none animate-glow-drift-1"
        />

        {/* Floating abstract curved-line pattern */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-20 animate-subtle-float"
          viewBox="0 0 600 800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M-50 220 C 120 140, 280 420, 650 260"
            stroke="url(#curvedGradient1)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M-80 380 C 160 270, 320 590, 660 410"
            stroke="url(#curvedGradient1)"
            strokeWidth="1.5"
          />
          <path
            d="M-30 520 C 210 430, 360 720, 650 560"
            stroke="url(#curvedGradient2)"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <circle cx="450" cy="300" r="140" stroke="#743CF5" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.4" />
          <defs>
            <linearGradient id="curvedGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#743CF5" />
              <stop offset="100%" stopColor="#A65CFF" />
            </linearGradient>
            <linearGradient id="curvedGradient2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9254F7" />
              <stop offset="100%" stopColor="#743CF5" />
            </linearGradient>
          </defs>
        </svg>

        {/* Top: Logo with entrance transition */}
        <div className="relative z-10 mb-4 md:mb-6 animate-entrance">
          <img
            src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/brandtalks-white.png?v=2`}
            alt="Brandtalks Media"
            className="h-7 lg:h-8 w-auto object-contain max-w-[130px] lg:max-w-[150px]"
          />
        </div>

        {/* Middle: Headline & Supporting Text */}
        <div className="relative z-10 max-w-md my-auto py-8 md:py-10 lg:py-12 animate-entrance animation-delay-120">
          <h2 className="text-2xl md:text-[28px] lg:text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-[1.2] whitespace-pre-line">
            Better relationships.{"\n"}Stronger business.
          </h2>
          <p className="mt-3 lg:mt-4 text-xs md:text-sm lg:text-base text-[#8E92BC] leading-relaxed">
            Your leads, clients and team—connected in one workspace.
          </p>
        </div>

        {/* Bottom Footer */}
        <div className="relative z-10 pt-4 lg:pt-6 border-t border-white/10 animate-entrance animation-delay-240">
          <span className="text-xs text-[#8E92BC] font-medium tracking-wide">
            Brandtalks Media CRM
          </span>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* RIGHT LOGIN FORM PANEL (#FAFAFD)                          */}
      {/* Full-width on mobile, responsive container on all sizes   */}
      {/* ========================================================= */}
      <main className="w-full md:w-[62%] lg:w-[58%] xl:w-[55%] flex flex-col justify-center items-center px-4 py-8 sm:px-8 sm:py-12 md:p-8 lg:p-12 xl:p-16 min-h-screen min-h-[100dvh] overflow-y-auto">
        <div className="w-full max-w-[420px] my-auto">
          {/* Mobile Logo: Displayed only on mobile screens (< 768px) */}
          <div className="md:hidden mb-6 sm:mb-8 flex justify-center animate-entrance">
            <img
              src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/brandtalks-black.png?v=2`}
              alt="Brandtalks Media"
              className="h-7 w-auto object-contain max-w-[135px]"
            />
          </div>

          {/* Form Header */}
          <header className="mb-6 sm:mb-8 animate-entrance animation-delay-60">
            <div className="w-7 h-1 rounded-full bg-[#743CF5] mb-3 transition-transform duration-300 hover:scale-x-125 origin-left" />
            <h1 className="text-2xl sm:text-[30px] font-bold text-[#17182D] tracking-tight leading-tight">
              Welcome back
            </h1>
            <p className="text-sm sm:text-base text-[#73788D] mt-1.5">
              Sign in to your workspace.
            </p>
          </header>

          {/* Login Form */}
          <form onSubmit={handleSignIn} className="space-y-4 sm:space-y-4.5" noValidate={false}>
            {/* Email Field */}
            <div className="animate-entrance animation-delay-120">
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#17182D] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative group">
                <Mail
                  className="w-4 h-4 text-[#73788D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-200 group-focus-within:text-[#743CF5]"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full h-[48px] sm:h-[50px] pl-10 pr-3.5 bg-white text-[16px] sm:text-sm text-[#17182D] placeholder:text-[#73788D]/60 border border-[#EBEDF5] hover:border-[#D0D4E4] rounded-[10px] focus:outline-none focus:ring-4 focus:ring-[#743CF5]/15 focus:border-[#743CF5] transition-all duration-200"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="animate-entrance animation-delay-180">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#17182D] mb-1.5"
              >
                Password
              </label>
              <div className="relative group">
                <Lock
                  className="w-4 h-4 text-[#73788D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-200 group-focus-within:text-[#743CF5]"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-[48px] sm:h-[50px] pl-10 pr-12 bg-white text-[16px] sm:text-sm text-[#17182D] placeholder:text-[#73788D]/60 border border-[#EBEDF5] hover:border-[#D0D4E4] rounded-[10px] focus:outline-none focus:ring-4 focus:ring-[#743CF5]/15 focus:border-[#743CF5] transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 flex items-center justify-center text-[#73788D] hover:text-[#743CF5] focus-visible:text-[#743CF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#743CF5]/30 rounded-[8px] transition-colors duration-200 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 transition-transform duration-150 active:scale-90" />
                  ) : (
                    <Eye className="w-4 h-4 transition-transform duration-150 active:scale-90" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password Row */}
            <div className="flex items-center justify-between text-xs sm:text-sm pt-0.5 animate-entrance animation-delay-240">
              <label className="flex items-center gap-2.5 cursor-pointer text-[#73788D] hover:text-[#17182D] select-none py-1.5 min-h-[44px] transition-colors duration-150">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#EBEDF5] text-[#743CF5] accent-[#743CF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#743CF5]/40 focus-visible:ring-offset-1 cursor-pointer transition-colors"
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => showBackendNotice('Password Reset API')}
                className="font-medium text-[#743CF5] hover:text-[#6229EE] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#743CF5]/40 rounded px-1.5 py-1.5 min-h-[44px] flex items-center transition-colors cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            {/* Error Banner */}
            {authError && (
              <div
                role="alert"
                className="rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {authError}
              </div>
            )}

            {/* Primary Sign In Button */}
            <div className="pt-1 animate-entrance animation-delay-300">
              <button
                type="submit"
                disabled={!!pendingAction}
                aria-busy={pendingAction === 'signin'}
                className="group w-full h-[48px] sm:h-[50px] rounded-[10px] bg-gradient-to-r from-[#743CF5] to-[#9254F7] hover:from-[#6c34f0] hover:to-[#8b4bf5] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-xs hover:shadow-md hover:shadow-[#743CF5]/25 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#743CF5] focus-visible:ring-offset-2 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed disabled:transform-none"
              >
                {pendingAction === 'signin' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 ease-out group-hover:translate-x-1" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Understated Demo Access Section */}
          <footer className="mt-8 pt-6 border-t border-[#EBEDF5] animate-entrance animation-delay-360">
            <p className="text-xs text-center text-[#73788D] mb-3">
              Demo preview · Authentication is not connected.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <button
                type="button"
                disabled={!!pendingAction}
                aria-busy={pendingAction === 'admin'}
                onClick={() => handleQuickDemo('Admin')}
                className="group flex items-center justify-center gap-1.5 min-h-[44px] h-[44px] px-2 sm:px-3 rounded-[10px] border border-[#EBEDF5] bg-white hover:bg-[#F5F0FF] hover:border-[#D6C2FA] hover:text-[#743CF5] text-[#17182D] text-[11.5px] sm:text-xs font-medium hover:-translate-y-0.5 hover:shadow-2xs active:translate-y-0 active:scale-[0.99] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#743CF5]/40 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed disabled:transform-none"
              >
                {pendingAction === 'admin' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#743CF5]" aria-hidden="true" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-[#743CF5] shrink-0 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
                    <span className="truncate">Explore Admin Demo</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={!!pendingAction}
                aria-busy={pendingAction === 'staff'}
                onClick={() => handleQuickDemo('Staff')}
                className="group flex items-center justify-center gap-1.5 min-h-[44px] h-[44px] px-2 sm:px-3 rounded-[10px] border border-[#EBEDF5] bg-white hover:bg-[#EFFBF5] hover:border-[#B7ECCF] hover:text-emerald-700 text-[#17182D] text-[11.5px] sm:text-xs font-medium hover:-translate-y-0.5 hover:shadow-2xs active:translate-y-0 active:scale-[0.99] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed disabled:transform-none"
              >
                {pendingAction === 'staff' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" aria-hidden="true" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
                    <span className="truncate">Explore Staff Demo</span>
                  </>
                )}
              </button>
            </div>

            {/* Fake Demo Login Credentials */}
            <div className="mt-4 rounded-[10px] border border-[#EBEDF5] bg-white p-3">
              <p className="text-[11px] font-semibold text-[#17182D] mb-2">
                Demo Login Credentials (click to fill):
              </p>
              <div className="space-y-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setAuthError(null);
                    }}
                    className="w-full flex items-center justify-between text-left px-2.5 py-1.5 rounded-lg bg-[#F8F9FD] hover:bg-[#F5F0FF] border border-transparent hover:border-[#D6C2FA] transition-colors cursor-pointer text-[11px]"
                  >
                    <span className="font-semibold text-[#17182D]">{acc.label}</span>
                    <span className="text-[#73788D] font-mono">
                      {acc.email} / {acc.password}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
