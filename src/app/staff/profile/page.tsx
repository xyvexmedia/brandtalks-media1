"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useCrm } from '@/context/CrmContext';
import { changeOwnPassword } from '@/app/actions/auth';
import {
  Users,
  Building2,
  CheckSquare,
  Award,
  KeyRound,
  LogOut,
} from 'lucide-react';

export default function StaffProfilePage() {
  const router = useRouter();
  const { currentUser, logout, leads, clients, tasks, showToast } = useCrm();
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (pwForm.next.length < 8) {
      setPwError('New password must be at least 8 characters');
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError('Passwords do not match');
      return;
    }
    setPwSaving(true);
    const res = await changeOwnPassword(pwForm.current, pwForm.next);
    setPwSaving(false);
    if (!res.success) {
      setPwError(res.error || 'Failed to update password');
      return;
    }
    setPwForm({ current: '', next: '', confirm: '' });
    showToast('Password Updated', 'Your password has been changed.', 'success');
  };

  const staffId = currentUser.id;
  const myLeads = leads.filter((l) => l.assignedStaffId === staffId);
  const myClients = clients.filter((c) => c.assignedStaffId === staffId);
  const myTasks = tasks.filter((t) => t.assignedStaffId === staffId);
  const completedTasks = myTasks.filter((t) => t.status === 'Completed');

  return (
    <AppShell title="My Profile" isStaffMode={true}>
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-crm-navy tracking-tight">Staff Profile</h2>
        <p className="text-xs sm:text-sm text-crm-slate mt-0.5">
          Your account identity, assigned metrics, and persona settings
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="bg-white rounded-xl border border-crm-border p-6 shadow-crm text-center flex flex-col items-center">
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center font-bold text-2xl mb-4 shadow-sm ${currentUser.avatarBg}`}
          >
            {currentUser.initials}
          </div>

          <h3 className="text-lg font-bold text-crm-navy">{currentUser.name}</h3>
          <p className="text-xs text-crm-slate mt-0.5">{currentUser.email}</p>

          <div className="mt-3 flex items-center gap-2">
            <StatusBadge status={currentUser.role} />
            <StatusBadge status={currentUser.status} />
          </div>

          <div className="w-full mt-6 pt-5 border-t border-crm-border text-left space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-crm-slate">Member ID:</span>
              <span className="font-mono font-medium text-crm-navy">{currentUser.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-crm-slate">Organization:</span>
              <span className="font-semibold text-crm-navy">Brandtalks Media</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-crm-slate">Portal Access:</span>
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
            className="w-full mt-6 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>

        {/* Assigned Metrics & Performance */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-crm-border p-6 shadow-crm">
            <h3 className="text-base font-bold text-crm-navy mb-4 flex items-center gap-2">
              <Award className="w-4 h-4 text-crm-primary" />
              <span>Assigned Performance Overview</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/70">
                <div className="flex items-center gap-1.5 text-xs text-crm-slate mb-1">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>My Leads</span>
                </div>
                <div className="text-xl font-bold text-crm-navy">{myLeads.length}</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/70">
                <div className="flex items-center gap-1.5 text-xs text-crm-slate mb-1">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>My Clients</span>
                </div>
                <div className="text-xl font-bold text-crm-navy">{myClients.length}</div>
              </div>

              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/70">
                <div className="flex items-center gap-1.5 text-xs text-crm-slate mb-1">
                  <CheckSquare className="w-3.5 h-3.5 text-purple-600" />
                  <span>Completed Tasks</span>
                </div>
                <div className="text-xl font-bold text-crm-navy">
                  {completedTasks.length} / {myTasks.length}
                </div>
              </div>
            </div>
          </div>

          {/* Change Password */}
          <div className="bg-white rounded-xl border border-crm-border p-6 shadow-crm">
            <h3 className="text-base font-bold text-crm-navy mb-2 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-crm-primary" />
              <span>Change Password</span>
            </h3>
            <p className="text-xs text-crm-slate mb-4">
              Update your account password (minimum 8 characters).
            </p>
            <form onSubmit={handleChangePassword} className="space-y-3 max-w-md">
              <div>
                <label className="block text-xs font-semibold text-crm-navy mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={pwForm.current}
                  onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-crm-navy mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.next}
                  onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-crm-navy mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.confirm}
                  onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg"
                />
              </div>
              {pwError && <p className="text-xs font-medium text-rose-600">{pwError}</p>}
              <button
                type="submit"
                disabled={pwSaving}
                className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg disabled:opacity-60"
              >
                {pwSaving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
