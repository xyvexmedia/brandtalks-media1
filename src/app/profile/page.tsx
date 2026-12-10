"use client";

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useCrm } from '@/context/CrmContext';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AdminProfilePage() {
  const router = useRouter();
  const { currentUser, logout } = useCrm();

  return (
    <AppShell title="My Profile">
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">
          My Profile &amp; Security
        </h2>
        <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
          Manage your profile picture, personal details, password, and two-step verification
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Summary Card */}
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-6 shadow-crm text-center flex flex-col items-center h-fit">
          <UserAvatar
            name={currentUser.name}
            initials={currentUser.initials}
            avatarBg={currentUser.avatarBg}
            avatarUrl={currentUser.avatarUrl}
            size="xl"
            className="mb-4 shadow-sm ring-4 ring-[#F5F0FF] dark:ring-[#23284B]"
          />

          <h3 className="text-lg font-bold text-crm-navy dark:text-[#F3F4F8]">{currentUser.name}</h3>
          {currentUser.jobTitle && (
            <p className="text-xs font-medium text-crm-primary mt-0.5">{currentUser.jobTitle}</p>
          )}
          <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">{currentUser.email}</p>

          <div className="mt-3 flex items-center gap-2">
            <StatusBadge status={currentUser.role} />
            <StatusBadge status={currentUser.status} />
          </div>

          {currentUser.bio && (
            <p className="mt-4 text-xs text-crm-slate dark:text-[#9DA3BF] leading-relaxed">
              {currentUser.bio}
            </p>
          )}

          <div className="w-full mt-6 pt-5 border-t border-crm-border dark:border-[#23284B] text-left space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-crm-slate dark:text-[#9DA3BF]">Phone:</span>
              <span className="font-medium text-crm-navy dark:text-[#F3F4F8]">
                {currentUser.phone || 'Not set'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-crm-slate dark:text-[#9DA3BF]">2-Step Verification:</span>
              <span
                className={
                  currentUser.twoFactorEnabled
                    ? 'font-semibold text-emerald-600 flex items-center gap-1'
                    : 'font-semibold text-amber-600'
                }
              >
                {currentUser.twoFactorEnabled ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" /> Enabled
                  </>
                ) : (
                  'Disabled'
                )}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/login');
              router.refresh();
            }}
            className="w-full mt-6 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>

        {/* Right Editor */}
        <div className="lg:col-span-2">
          <ProfileEditor />
        </div>
      </div>
    </AppShell>
  );
}
