"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useCrm } from '@/context/CrmContext';
import {
  User,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Users,
  Building2,
  CheckSquare,
  Award,
  Sparkles,
  LogOut,
} from 'lucide-react';
import Link from 'next/link';

export default function StaffProfilePage() {
  const router = useRouter();
  const { currentUser, staffList, canSwitchAccounts, switchToAccount, logout, leads, clients, tasks } = useCrm();

  const staffId = currentUser.id || 'staff-2';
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
            onClick={() => {
              logout();
              router.push('/login');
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

          {/* Account switcher: admins only (staff cannot open other accounts) */}
          {canSwitchAccounts && (
          <div className="bg-white rounded-xl border border-crm-border p-6 shadow-crm">
            <h3 className="text-base font-bold text-crm-navy mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Switch Account</span>
            </h3>
            <p className="text-xs text-crm-slate mb-4">
              Open any staff member's account to see their portal.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {staffList
                .filter((staff) => staff.role !== 'Admin')
                .map((staff) => (
                  <button
                    key={staff.id}
                    onClick={() => switchToAccount(staff)}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                      currentUser.id === staff.id
                        ? 'border-crm-primary ring-2 ring-crm-primary/20 bg-blue-50/40'
                        : 'border-crm-border hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${staff.avatarBg}`}
                      >
                        {staff.initials}
                      </div>
                      <div>
                        <div className="font-bold text-xs text-crm-navy">{staff.name}</div>
                        <div className="text-[10px] text-crm-slate">{staff.role}</div>
                      </div>
                    </div>

                    {currentUser.id === staff.id ? (
                      <CheckCircle2 className="w-4 h-4 text-crm-primary" />
                    ) : null}
                  </button>
                ))}
            </div>
          </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
