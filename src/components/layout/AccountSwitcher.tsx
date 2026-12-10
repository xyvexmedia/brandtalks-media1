"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Search, ShieldCheck, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useCrm } from '@/context/CrmContext';
import type { Staff } from '@/types/crm';

interface AccountSwitcherProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Account switcher: a bottom sheet on mobile, a centered dialog on desktop.
 * Only admins (or an admin currently inside a staff account) can use it.
 */
export const AccountSwitcher: React.FC<AccountSwitcherProps> = ({ open, onClose }) => {
  const router = useRouter();
  const { currentUser, adminUser, staffList, canSwitchAccounts, switchToAccount, switchBackToAdmin } =
    useCrm();
  const [query, setQuery] = useState('');

  if (!open || !canSwitchAccounts) return null;

  const admin = adminUser || currentUser;
  const q = query.trim().toLowerCase();
  const staffAccounts = staffList.filter(
    (s) =>
      s.role === 'Staff' &&
      s.status === 'Active' &&
      (!q || s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q))
  );

  const close = () => {
    setQuery('');
    onClose();
  };

  const openStaff = (staff: Staff) => {
    switchToAccount(staff);
    close();
    router.push('/staff/dashboard');
  };

  const openAdmin = () => {
    switchBackToAdmin();
    close();
    router.push('/dashboard');
  };

  const rowClass = (active: boolean) =>
    clsx(
      'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors min-h-[52px] active:scale-[0.99]',
      active
        ? 'bg-gradient-to-r from-[#743CF5] to-[#A65CFF] text-white shadow-xs'
        : 'hover:bg-slate-50 dark:hover:bg-[#1E2347] text-[#17182D] dark:text-[#F3F4F8]'
    );

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Switch account"
        className="relative w-full sm:max-w-md max-h-[85vh] flex flex-col bg-white dark:bg-[#151934] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#EBEDF5] dark:border-[#272E54] pb-[max(env(safe-area-inset-bottom),0.75rem)] animate-in slide-in-from-bottom-5"
      >
        <div className="sm:hidden mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-[#2D3261]" />
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <h3 className="text-sm font-bold text-[#17182D] dark:text-[#F3F4F8]">Switch Account</h3>
          <button
            onClick={close}
            className="p-2 rounded-lg text-[#73788D] dark:text-[#9DA3BF] hover:bg-slate-100 dark:hover:bg-[#1C2142]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#272E54] bg-[#F8F9FD] dark:bg-[#12152B]">
            <Search className="w-4 h-4 text-[#73788D]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search staff"
              className="flex-1 bg-transparent text-sm outline-none text-[#17182D] dark:text-[#F3F4F8] placeholder:text-[#9DA3BF]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-2 space-y-1">
          <p className="px-1 pt-1 text-[10px] font-bold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider">
            Admin
          </p>
          <button onClick={openAdmin} className={rowClass(currentUser.id === admin.id)}>
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 shrink-0 rounded-full bg-[#241B4B] text-[#C49BFF] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold truncate">{admin.name}</span>
                <span className="block text-[10px] opacity-75">Admin Portal</span>
              </span>
            </span>
            {currentUser.id === admin.id && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          </button>

          <p className="px-1 pt-2 text-[10px] font-bold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider">
            Staff Accounts
          </p>
          {staffAccounts.length === 0 && (
            <p className="px-2 py-3 text-xs text-[#73788D] dark:text-[#9DA3BF]">No staff accounts found.</p>
          )}
          {staffAccounts.map((staff) => {
            const active = currentUser.id === staff.id;
            return (
              <button key={staff.id} onClick={() => openStaff(staff)} className={rowClass(active)}>
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={clsx(
                      'w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-bold text-xs',
                      staff.avatarBg
                    )}
                  >
                    {staff.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold truncate">{staff.name}</span>
                    <span className="block text-[10px] opacity-75 truncate">{staff.email}</span>
                  </span>
                </span>
                {active && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
