"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Building2,
  CheckSquare,
  LayoutGrid,
  CreditCard,
  BarChart3,
  Bell,
  Settings,
  UserCog,
  Sun,
  Moon,
  ShieldCheck,
  UserCheck,
  LogOut,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useCrm } from '@/context/CrmContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { switchToStaff, switchBackToAdmin } from '@/app/actions/auth';
import { ArrowLeft, ChevronDown, ArrowRight } from 'lucide-react';

interface BottomNavProps {
  onToggleSidebar?: () => void;
  isStaffMode?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  isStaffMode = false,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const {
    leads,
    tasks,
    notifications,
    currentUser,
    realUser,
    isSwitched,
    staffList,
    theme,
    toggleTheme,
    logout,
    showToast,
  } = useCrm();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [switchListOpen, setSwitchListOpen] = useState(false);
  const [switchingAccount, setSwitchingAccount] = useState(false);

  const activeStaffTargets = staffList.filter((s) => s.status === 'Active' && s.role === 'Staff');

  const handleSwitchStaff = async (staffId: string) => {
    if (switchingAccount) return;
    setSwitchingAccount(true);
    const res = await switchToStaff(staffId);
    setSwitchingAccount(false);
    if (res.success) {
      setSheetOpen(false);
      router.push(res.redirectTo);
      router.refresh();
    } else {
      showToast('Error', res.error || 'Failed to switch account', 'warning');
    }
  };

  const handleSwitchBack = async () => {
    if (switchingAccount) return;
    setSwitchingAccount(true);
    const res = await switchBackToAdmin();
    setSwitchingAccount(false);
    if (res.success) {
      setSheetOpen(false);
      router.push(res.redirectTo);
      router.refresh();
    } else {
      showToast('Error', res.error || 'Failed to switch back to admin', 'warning');
    }
  };

  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const pendingTasksCount = tasks.filter((t) => t.status === 'Pending').length;

  useEffect(() => {
    setSheetOpen(false);
    setSwitchListOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheetOpen]);

  const adminNav = [
    { label: 'Home', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Leads', href: '/leads', icon: Users, badge: leads.length },
    { label: 'Clients', href: '/clients', icon: Building2 },
    {
      label: 'Tasks',
      href: '/tasks',
      icon: CheckSquare,
      badge: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
  ];

  const staffNav = [
    { label: 'Home', href: '/staff/dashboard', icon: LayoutDashboard },
    { label: 'My Leads', href: '/staff/leads', icon: Users },
    { label: 'Clients', href: '/staff/clients', icon: Building2 },
    {
      label: 'Tasks',
      href: '/staff/tasks',
      icon: CheckSquare,
      badge: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
  ];

  const items = isStaffMode ? staffNav : adminNav;

  const sheetTiles = isStaffMode
    ? [
        { label: 'Payments', href: '/staff/payments', icon: CreditCard, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
        {
          label: 'Alerts',
          href: '/staff/notifications',
          icon: Bell,
          badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
          color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40',
        },
        { label: 'Profile & 2FA', href: '/staff/profile', icon: UserCog, color: 'text-[#743CF5] dark:text-[#B47EFF] bg-[#F5F0FF] dark:bg-[#743CF5]/20' },
      ]
    : [
        { label: 'Payments', href: '/payments', icon: CreditCard, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
        { label: 'Reports', href: '/reports', icon: BarChart3, color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40' },
        {
          label: 'Alerts',
          href: '/notifications',
          icon: Bell,
          badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
          color: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40',
        },
        { label: 'Profile & 2FA', href: '/profile', icon: UserCog, color: 'text-[#743CF5] dark:text-[#B47EFF] bg-[#F5F0FF] dark:bg-[#743CF5]/20' },
        { label: 'Settings', href: '/settings', icon: Settings, color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40' },
      ];

  const handleLogout = async () => {
    setSheetOpen(false);
    await logout();
    router.push('/login');
    router.refresh();
  };

  return (
    <>
      {/* Dedicated Bottom Sheet Menu (completely separate from top/side menu) */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
            onClick={() => setSheetOpen(false)}
          />

          {/* Slide-Up Sheet */}
          <div
            role="dialog"
            aria-label="Quick Menu"
            className="relative z-10 w-full max-w-lg mx-auto bg-white dark:bg-[#12151C] border-t sm:border border-[#EBEDF5] dark:border-white/[0.08] rounded-t-[28px] sm:rounded-[28px] sm:mb-4 shadow-[0_-12px_40px_rgba(15,23,42,0.2)] dark:shadow-[0_-12px_40px_rgba(0,0,0,0.85)] px-5 pt-3 pb-[max(env(safe-area-inset-bottom),1.5rem)] animate-in slide-in-from-bottom-6 duration-200"
          >
            {/* Drag Handle */}
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20 mx-auto mb-4" />

            {/* User Profile Card inside Bottom Sheet */}
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#181C26] border border-[#EBEDF5] dark:border-white/[0.06] mb-4">
              <Link
                href={isStaffMode ? '/staff/profile' : '/profile'}
                onClick={() => setSheetOpen(false)}
                className="flex items-center gap-3 min-w-0 flex-1"
              >
                <UserAvatar
                  name={currentUser.name}
                  initials={currentUser.initials}
                  avatarBg={currentUser.avatarBg}
                  avatarUrl={currentUser.avatarUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#17182D] dark:text-white truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] truncate">
                    {currentUser.jobTitle || currentUser.role} · Tap to edit profile
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close menu"
                className="w-8 h-8 rounded-full bg-white dark:bg-[#12151C] border border-[#EBEDF5] dark:border-white/10 text-[#73788D] dark:text-white/70 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tile Grid */}
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {sheetTiles.map((tile) => {
                const Icon = tile.icon;
                const isActive = pathname === tile.href || pathname?.startsWith(tile.href + '/');
                return (
                  <Link
                    key={tile.href}
                    href={tile.href}
                    onClick={() => setSheetOpen(false)}
                    className={clsx(
                      'relative flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border transition-all active:scale-95',
                      isActive
                        ? 'border-[#743CF5] bg-[#F5F0FF]/70 dark:border-[#B8F527]/40 dark:bg-[#B8F527]/10'
                        : 'border-[#EBEDF5] dark:border-white/[0.06] bg-white dark:bg-[#181C26] hover:bg-slate-50 dark:hover:bg-[#1E2330]'
                    )}
                  >
                    <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center relative', tile.color)}>
                      <Icon className="w-5 h-5" />
                      {tile.badge !== undefined && (
                        <span className="absolute -top-1.5 -right-1.5 px-1.5 min-w-[18px] h-[18px] rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {tile.badge > 99 ? '99+' : tile.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-[#17182D] dark:text-white text-center leading-tight">
                      {tile.label}
                    </span>
                  </Link>
                );
              })}

              {/* Theme Toggle Tile */}
              <button
                type="button"
                onClick={toggleTheme}
                className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl border border-[#EBEDF5] dark:border-white/[0.06] bg-white dark:bg-[#181C26] hover:bg-slate-50 dark:hover:bg-[#1E2330] transition-all active:scale-95"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-amber-500/15 text-[#5F30C8] dark:text-amber-400">
                  {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </div>
                <span className="text-[11px] font-semibold text-[#17182D] dark:text-white text-center leading-tight">
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </span>
              </button>
            </div>

            {/* Admin Switch Account Card (Expandable Vertical Account Switcher) */}
            {realUser?.role === 'Admin' && !isSwitched && activeStaffTargets.length > 0 && (
              <div className="mb-4 rounded-2xl border border-[#E9DDFF] dark:border-[#743CF5]/25 bg-gradient-to-br from-[#F8F5FF] to-white dark:from-[#1B1734] dark:to-[#151822] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSwitchListOpen((prev) => !prev)}
                  aria-expanded={switchListOpen}
                  className="w-full flex items-center justify-between gap-3 p-3 text-left active:scale-[0.99] transition-transform"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#743CF5] to-[#A65CFF] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <UserCheck className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#17182D] dark:text-white">
                        Switch Account
                      </p>
                      <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] truncate">
                        Preview as {activeStaffTargets.length} active staff member{activeStaffTargets.length > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#743CF5]/10 dark:bg-[#743CF5]/25 text-[#743CF5] dark:text-[#C49BFF] text-[10px] font-bold">
                      {activeStaffTargets.length}
                    </span>
                    <ChevronDown
                      className={clsx(
                        'w-4 h-4 text-[#73788D] dark:text-[#9DA3BF] transition-transform duration-200',
                        switchListOpen && 'rotate-180'
                      )}
                    />
                  </div>
                </button>

                {switchListOpen && (
                  <div className="px-2.5 pb-2.5 pt-1 space-y-1.5 border-t border-[#E9DDFF]/70 dark:border-white/[0.06] max-h-48 overflow-y-auto">
                    {activeStaffTargets.map((staff) => (
                      <button
                        key={staff.id}
                        type="button"
                        disabled={switchingAccount}
                        onClick={() => handleSwitchStaff(staff.id)}
                        className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white dark:bg-[#12151C] border border-[#EBEDF5] dark:border-white/[0.06] hover:border-[#743CF5]/40 active:scale-[0.98] transition-all text-left disabled:opacity-60"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar
                            name={staff.name}
                            initials={staff.initials}
                            avatarBg={staff.avatarBg}
                            avatarUrl={staff.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#17182D] dark:text-white truncate">
                              {staff.name}
                            </p>
                            <p className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] truncate">
                              {staff.jobTitle || staff.role}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] text-[10px] font-bold shrink-0">
                          <span>Switch</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {realUser?.role === 'Admin' && isSwitched && (
              <button
                type="button"
                disabled={switchingAccount}
                onClick={handleSwitchBack}
                className="w-full mb-3 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 active:scale-98 transition-all disabled:opacity-60"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Admin Account</span>
              </button>
            )}

            {/* Footer Actions: Workspace Switch + Sign Out */}
            <div className="flex items-center gap-2.5">
              {(!isStaffMode || currentUser.role === 'Admin') && (
                <Link
                  href={isStaffMode ? '/dashboard' : '/staff/dashboard'}
                  onClick={() => setSheetOpen(false)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs font-semibold bg-[#F5F0FF] dark:bg-[#1C2133] text-[#743CF5] dark:text-[#B47EFF] border border-[#E9DDFF] dark:border-white/10 active:scale-98 transition-all"
                >
                  {isStaffMode ? (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Admin Portal</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4 text-emerald-500" />
                      <span>Staff Portal</span>
                    </>
                  )}
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 active:scale-98 transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Floating Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 lg:hidden px-3 pb-[max(env(safe-area-inset-bottom),0.625rem)] pt-1 select-none pointer-events-none"
      >
        <div className="pointer-events-auto flex items-center justify-around max-w-lg mx-auto bg-white/95 dark:bg-[#12151C]/95 backdrop-blur-xl border border-[#EBEDF5] dark:border-white/[0.08] rounded-[24px] shadow-[0_10px_35px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_35px_rgba(0,0,0,0.7)] px-1.5 py-1.5">
          {items.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && item.href !== '/staff/dashboard' && pathname?.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex flex-col items-center justify-center py-1.5 px-3 rounded-[18px] relative transition-all active:scale-95 min-w-[58px] min-h-[50px]',
                  isActive
                    ? 'bg-[#F5F0FF] border border-[#743CF5]/30 text-[#743CF5] dark:bg-gradient-to-b dark:from-[#B8F527]/20 dark:to-[#84CC16]/5 dark:border-[#A3E635]/35 dark:text-[#B8F527] dark:shadow-[0_0_18px_rgba(163,230,53,0.18)]'
                    : 'text-[#73788D] hover:text-[#17182D] dark:text-white/65 dark:hover:text-white border border-transparent'
                )}
              >
                <div className="relative">
                  <Icon
                    className={clsx(
                      'w-5 h-5 transition-transform',
                      isActive ? 'stroke-[2.2] scale-105' : 'stroke-[1.75]'
                    )}
                  />
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2 px-1 min-w-[15px] h-[15px] rounded-full bg-[#743CF5] text-white dark:bg-[#B8F527] dark:text-[#080A0F] text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-[#12151C]">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span
                  className={clsx(
                    'text-[10px] mt-1 tracking-tight transition-all',
                    isActive ? 'font-bold text-[#743CF5] dark:text-[#B8F527]' : 'font-medium text-[#73788D] dark:text-white/65'
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* Bottom Sheet Menu Trigger */}
          <button
            type="button"
            onClick={() => setSheetOpen((prev) => !prev)}
            aria-expanded={sheetOpen}
            aria-label="Open Quick Menu"
            className={clsx(
              'flex flex-col items-center justify-center py-1.5 px-3 rounded-[18px] relative transition-all active:scale-95 min-w-[58px] min-h-[50px] border',
              sheetOpen
                ? 'bg-[#F5F0FF] border-[#743CF5]/30 text-[#743CF5] dark:bg-[#B8F527]/15 dark:border-[#A3E635]/35 dark:text-[#B8F527]'
                : 'text-[#73788D] hover:text-[#17182D] dark:text-white/65 dark:hover:text-white border-transparent'
            )}
          >
            <div className="relative">
              <LayoutGrid className="w-5 h-5 stroke-[1.75]" />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#12151C]" />
              )}
            </div>
            <span className="text-[10px] mt-1 font-medium tracking-tight">
              Menu
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
