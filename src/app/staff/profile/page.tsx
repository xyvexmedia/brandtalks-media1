"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { ProfileEditor } from '@/components/profile/ProfileEditor';
import { useCrm } from '@/context/CrmContext';
import {
  Users,
  Building2,
  CheckSquare,
  Award,
  LogOut,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';

export default function StaffProfilePage() {
  const router = useRouter();
  const { currentUser, logout, leads, clients, tasks, theme, toggleTheme } = useCrm();

  const staffId = currentUser.id;
  const myLeads = leads.filter((l) => l.assignedStaffId === staffId);
  const myClients = clients.filter((c) => c.assignedStaffId === staffId);
  const myTasks = tasks.filter((t) => t.assignedStaffId === staffId);
  const completedTasks = myTasks.filter((t) => t.status === 'Completed');

  return (
    <AppShell title="My Profile" isStaffMode={true}>
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">
          Staff Profile &amp; Security
        </h2>
        <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
          Edit your profile picture, personal details, 2-step verification, and appearance
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Summary Card */}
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

          <div className="w-full mt-6 pt-5 border-t border-crm-border dark:border-[#23284B] text-left space-y-3 text-xs">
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
            <div className="flex items-center justify-between">
              <span className="text-crm-slate dark:text-[#9DA3BF]">Portal Access:</span>
              <span className="font-semibold text-emerald-600">Assigned Records Only</span>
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

        {/* Right Column: Performance + Appearance + Full Profile & 2FA Editor */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-6 shadow-crm">
            <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8] mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-crm-primary" />
              <span>Assigned Performance Overview</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-100 dark:border-[#23284B] bg-slate-50/70 dark:bg-[#171B36]">
                <div className="flex items-center gap-1.5 text-xs text-crm-slate dark:text-[#9DA3BF] mb-1">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>My Leads</span>
                </div>
                <div className="text-xl font-bold text-crm-navy dark:text-[#F3F4F8]">{myLeads.length}</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 dark:border-[#23284B] bg-slate-50/70 dark:bg-[#171B36]">
                <div className="flex items-center gap-1.5 text-xs text-crm-slate dark:text-[#9DA3BF] mb-1">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>My Clients</span>
                </div>
                <div className="text-xl font-bold text-crm-navy dark:text-[#F3F4F8]">{myClients.length}</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 dark:border-[#23284B] bg-slate-50/70 dark:bg-[#171B36]">
                <div className="flex items-center gap-1.5 text-xs text-crm-slate dark:text-[#9DA3BF] mb-1">
                  <CheckSquare className="w-3.5 h-3.5 text-purple-600" />
                  <span>Completed Tasks</span>
                </div>
                <div className="text-xl font-bold text-crm-navy dark:text-[#F3F4F8]">
                  {completedTasks.length} / {myTasks.length}
                </div>
              </div>
            </div>
          </div>

          {/* Appearance / Theme */}
          <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-6 shadow-crm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8]">Appearance</h3>
                <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
                  Switch between Light Mode and Dark Mode
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (theme !== 'light') toggleTheme();
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    theme === 'light'
                      ? 'border-[#743CF5] bg-[#F5F0FF] text-[#743CF5] ring-2 ring-[#743CF5]/20'
                      : 'border-crm-border dark:border-[#23284B] text-crm-slate dark:text-[#9DA3BF]'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>Light Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (theme !== 'dark') toggleTheme();
                  }}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    theme === 'dark'
                      ? 'border-[#B8F527] bg-[#B8F527]/15 text-[#B8F527] lg:border-[#743CF5] lg:bg-[#743CF5]/20 lg:text-[#B47EFF] ring-2 ring-[#B8F527]/20 lg:ring-[#743CF5]/20'
                      : 'border-crm-border dark:border-[#23284B] text-crm-slate dark:text-[#9DA3BF]'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>Dark Mode</span>
                </button>
              </div>
            </div>
          </div>

          <ProfileEditor />
        </div>
      </div>
    </AppShell>
  );
}
