"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Bell,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  KeyRound,
  UserCheck,
  UserCog,
} from 'lucide-react';
import { useCrm } from '@/context/CrmContext';
import { changeOwnPassword, switchToStaff } from '@/app/actions/auth';
import { FormDialog } from '@/components/ui/FormDialog';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { clsx } from 'clsx';

interface TopbarProps {
  onToggleSidebar: () => void;
  title?: string;
  isStaffMode?: boolean;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar, title, isStaffMode = false }) => {
  const router = useRouter();
  const {
    currentUser,
    realUser,
    isSwitched,
    logout,
    staffList,
    notifications,
    showToast,
    showBackendNotice,
    theme,
    toggleTheme,
  } = useCrm();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifPreview, setShowNotifPreview] = useState(false);
  const [showSwitchMenu, setShowSwitchMenu] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeStaffTargets = staffList.filter((s) => s.status === 'Active' && s.role === 'Staff');

  const handleLogout = async () => {
    setShowProfileMenu(false);
    await logout();
    router.push('/login');
    router.refresh();
  };

  const handleSwitchStaff = async (staffId: string) => {
    setShowSwitchMenu(false);
    setShowProfileMenu(false);
    const res = await switchToStaff(staffId);
    if (res.success) {
      router.push(res.redirectTo);
      router.refresh();
    } else {
      showToast('Error', res.error || 'Failed to switch account', 'warning');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (passwordForm.next.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordError('Passwords do not match');
      return;
    }
    setPasswordSaving(true);
    const res = await changeOwnPassword(passwordForm.current, passwordForm.next);
    setPasswordSaving(false);
    if (!res.success) {
      setPasswordError(res.error || 'Failed to update password');
      return;
    }
    setIsChangePasswordOpen(false);
    setPasswordForm({ current: '', next: '', confirm: '' });
    showToast('Password Updated', 'Your password has been changed successfully.', 'success');
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#080A0F] lg:dark:bg-[#12152B] border-b border-[#EBEDF5] dark:border-white/[0.06] lg:dark:border-[#23284B] px-4 sm:px-6 flex items-center justify-between shadow-2xs transition-colors duration-200">
      {/* Left: Mobile Brand Logo & Desktop Breadcrumb */}
      <div className="flex items-center gap-3">
        {/* Mobile Brand Logo */}
        <Link href={isStaffMode ? '/staff/dashboard' : '/dashboard'} className="lg:hidden flex items-center gap-3">
          <img
            src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/${theme === 'dark' ? 'brandtalks-white.png' : 'brandtalks-black.png'}?v=2`}
            alt="Brandtalks Media"
            className="h-6 w-auto object-contain max-w-[105px]"
          />
        </Link>

        {/* Desktop Topbar Breadcrumb: keeps only 1 main Dashboard heading on page */}
        <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-2 text-xs text-[#73788D] dark:text-[#9DA3BF]">
          <Link
            href={isStaffMode ? '/staff/dashboard' : '/dashboard'}
            className="hover:text-[#743CF5] dark:hover:text-[#B47EFF] transition-colors font-medium text-[#73788D] dark:text-[#9DA3BF]"
          >
            {isStaffMode ? 'Staff Portal' : 'CRM'}
          </Link>
          <span className="text-[#CBD5E1] dark:text-[#3B4268]">/</span>
          <span className="font-semibold text-[#17182D] dark:text-[#F3F4F8]">{title || 'Dashboard'}</span>
        </nav>
      </div>

      {/* Right controls: Theme Toggle (desktop), Search (desktop), Notifications, Profile Avatar (desktop) */}
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {/* Theme Toggle Button (Desktop) */}
        <button
          onClick={toggleTheme}
          className="hidden lg:flex p-2 rounded-xl text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#1C2142] transition-all min-w-[36px] min-h-[36px] items-center justify-center border border-transparent dark:border-[#272E54]"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Dark Mode"
        >
          {theme === 'dark' ? (
            <Sun className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-amber-400 animate-in spin-in-180 duration-200" />
          ) : (
            <Moon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#5F30C8] animate-in spin-in-180 duration-200" />
          )}
        </button>

        {/* Quick Search Trigger (Desktop) */}
        <button
          onClick={() => showBackendNotice('Global Search API')}
          className="hidden lg:flex p-2 rounded-xl text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#1C2142] transition-colors"
          title="Search"
        >
          <Search className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifPreview(!showNotifPreview);
              setShowProfileMenu(false);
            }}
            className="w-10 h-10 lg:w-auto lg:h-auto lg:p-2 rounded-full lg:rounded-xl bg-slate-100 dark:bg-[#131620] lg:bg-transparent lg:dark:bg-transparent border border-[#EBEDF5] dark:border-white/10 lg:border-transparent lg:dark:border-transparent text-[#17182D] dark:text-white/90 lg:text-[#73788D] lg:dark:text-[#9DA3BF] hover:bg-slate-200 dark:hover:bg-[#1C2030] lg:hover:bg-slate-100 lg:dark:hover:bg-[#1C2142] transition-colors relative active:scale-95 min-w-[36px] min-h-[36px] flex items-center justify-center"
            title="Notifications"
          >
            <Bell className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 lg:top-1.5 lg:right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#131620] lg:dark:ring-[#12152B]" />
            )}
          </button>

          {showNotifPreview && (
            <>
              {/* Mobile click-outside backdrop */}
              <div
                className="fixed inset-0 z-40 bg-black/20 sm:bg-transparent"
                onClick={() => setShowNotifPreview(false)}
              />
              <div className="absolute right-0 mt-2 w-[min(calc(100vw-1.5rem),20rem)] bg-white dark:bg-[#151934] rounded-2xl shadow-2xl border border-[#EBEDF5] dark:border-[#272E54] p-3 z-50 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between pb-2 border-b border-[#EBEDF5] dark:border-[#23284B]">
                  <span className="font-bold text-xs text-[#17182D] dark:text-[#F3F4F8]">Recent Notifications</span>
                  <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] font-medium">
                    {unreadCount} unread
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-[#23284B] max-h-60 overflow-y-auto py-1">
                  {notifications.slice(0, 4).map((n) => (
                    <div key={n.id} className="py-2 text-xs">
                      <p className="font-semibold text-[#17182D] dark:text-[#F3F4F8] flex items-center justify-between">
                        <span>{n.title}</span>
                        <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] font-normal">{n.timestamp}</span>
                      </p>
                      <p className="text-[#73788D] dark:text-[#9DA3BF] text-[11px] line-clamp-1 mt-0.5">{n.description}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#EBEDF5] dark:border-[#23284B] text-center">
                  <Link
                    href={isStaffMode ? '/staff/notifications' : '/notifications'}
                    onClick={() => setShowNotifPreview(false)}
                    className="text-xs text-[#743CF5] dark:text-[#B47EFF] font-semibold hover:underline block py-1"
                  >
                    View all notifications →
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Admin Switch Account Dropdown (desktop only; mobile uses the Bottom Sheet Menu) */}
        {realUser?.role === 'Admin' && !isSwitched && activeStaffTargets.length > 0 && (
          <div className="relative hidden lg:block">
            <button
              onClick={() => {
                setShowSwitchMenu(!showSwitchMenu);
                setShowProfileMenu(false);
                setShowNotifPreview(false);
              }}
              aria-label="Switch to staff account"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EBEDF5] dark:border-[#272E54] bg-slate-50/80 dark:bg-[#171B36] hover:bg-slate-100 dark:hover:bg-[#1C2142] text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8] transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#B47EFF] shrink-0" />
              <span>Switch account</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#73788D]" />
            </button>

            {showSwitchMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowSwitchMenu(false)} />
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#151934] rounded-2xl shadow-2xl border border-[#EBEDF5] dark:border-[#272E54] p-2 z-50">
                  <div className="px-2.5 py-1.5 border-b border-[#EBEDF5] dark:border-[#23284B] mb-1">
                    <p className="text-[10px] font-bold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider">
                      Switch to Staff Account
                    </p>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-0.5">
                    {activeStaffTargets.map((staff) => (
                      <button
                        key={staff.id}
                        onClick={() => handleSwitchStaff(staff.id)}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs hover:bg-slate-50 dark:hover:bg-[#1E2347] text-[#17182D] dark:text-[#F3F4F8] transition-colors text-left"
                      >
                        <UserAvatar
                          name={staff.name}
                          initials={staff.initials}
                          avatarBg={staff.avatarBg}
                          avatarUrl={staff.avatarUrl}
                          size="xs"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold truncate">{staff.name}</div>
                          <div className="text-[10px] text-[#73788D] dark:text-[#9DA3BF]">{staff.role}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* User Profile Menu (Desktop) */}
        <div className="relative hidden lg:block">
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifPreview(false);
            }}
            className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-[#743CF5]/20 transition-all active:scale-95"
          >
            <UserAvatar
              name={currentUser.name}
              initials={currentUser.initials}
              avatarBg="bg-gradient-to-tr from-[#743CF5] to-[#A65CFF] text-white shadow-xs"
              avatarUrl={currentUser.avatarUrl}
              size="sm"
            />
            <div className="hidden xl:flex flex-col text-left">
              <span className="text-xs font-bold text-[#17182D] dark:text-[#F3F4F8] leading-none">
                {currentUser.name}
              </span>
              <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] font-medium">
                {currentUser.role}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#73788D] dark:text-[#9DA3BF] hidden sm:block" />
          </button>

          {showProfileMenu && (
            <>
              {/* Mobile click-outside backdrop */}
              <div
                className="fixed inset-0 z-40 bg-black/20 sm:bg-transparent"
                onClick={() => setShowProfileMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-[min(calc(100vw-1.5rem),17rem)] bg-white dark:bg-[#151934] rounded-2xl shadow-2xl border border-[#EBEDF5] dark:border-[#272E54] p-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-2 border-b border-[#EBEDF5] dark:border-[#23284B]">
                  <p className="font-bold text-xs text-[#17182D] dark:text-[#F3F4F8]">{currentUser.name}</p>
                  <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] truncate">{currentUser.email}</p>
                  <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] border border-[#EDE5FF] dark:border-[#743CF5]/30">
                    Role: {currentUser.role}
                  </span>
                </div>

                {/* Actions */}
                <div className="p-1 space-y-0.5 text-xs">
                  <Link
                    href={isStaffMode ? '/staff/profile' : '/profile'}
                    onClick={() => setShowProfileMenu(false)}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[#17182D] dark:text-[#F3F4F8] hover:bg-slate-50 dark:hover:bg-[#1E2347] transition-colors"
                  >
                    <UserCog className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#B47EFF]" />
                    <span>Edit Profile &amp; 2FA</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setPasswordError(null);
                      setIsChangePasswordOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[#17182D] dark:text-[#F3F4F8] hover:bg-slate-50 dark:hover:bg-[#1E2347] transition-colors"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#73788D]" />
                    <span>Change Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

      <FormDialog
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        title="Change Password"
        subtitle="Update your account password"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Current Password</label>
            <input
              type="password"
              required
              value={passwordForm.current}
              onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">New Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={passwordForm.next}
              onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={passwordForm.confirm}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          {passwordError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{passwordError}</p>
          )}
          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(false)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={passwordSaving}
              className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg disabled:opacity-60"
            >
              {passwordSaving ? 'Saving...' : 'Update Password'}
            </button>
          </div>
        </form>
      </FormDialog>
      </div>
    </header>
  );
};
