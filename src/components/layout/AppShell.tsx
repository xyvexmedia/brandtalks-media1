"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { BottomNav } from './BottomNav';
import { useCrm } from '@/context/CrmContext';
import { switchBackToAdmin, switchToStaff } from '@/app/actions/auth';
import { AlertCircle, ArrowLeft, Eye, X } from 'lucide-react';

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  isStaffMode?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({ children, title, isStaffMode = false }) => {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const {
    currentUser,
    realUser,
    isSwitched,
    staffList,
    isAuthenticated,
    authLoaded,
    toast,
    showToast,
    clearToast,
  } = useCrm();

  const isUnauthorizedAdminAccess = isAuthenticated && !isStaffMode && currentUser.role !== 'Admin';
  const activeStaffTargets = staffList.filter((s) => s.status === 'Active' && s.role === 'Staff');

  const handleSwitchStaff = async (staffId: string) => {
    if (!staffId || switching) return;
    setSwitching(true);
    const res = await switchToStaff(staffId);
    setSwitching(false);
    if (res.success) {
      router.push(res.redirectTo);
      router.refresh();
    } else {
      showToast('Error', res.error || 'Failed to switch account', 'warning');
    }
  };

  const handleSwitchBack = async () => {
    if (switching) return;
    setSwitching(true);
    const res = await switchBackToAdmin();
    setSwitching(false);
    if (res.success) {
      router.push(res.redirectTo);
      router.refresh();
    } else {
      showToast('Error', res.error || 'Failed to switch back to admin', 'warning');
    }
  };

  useEffect(() => {
    if (!authLoaded) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (isUnauthorizedAdminAccess) {
      router.replace('/staff/dashboard');
    }
  }, [authLoaded, isAuthenticated, isUnauthorizedAdminAccess, router]);

  if (!authLoaded || !isAuthenticated || isUnauthorizedAdminAccess) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#080A0F] lg:bg-[#F8F9FD] lg:dark:bg-[#0B0D1E] text-white lg:text-[#17182D] lg:dark:text-[#F3F4F8] flex transition-colors duration-200">
      {/* Sidebar Navigation: 240px */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isStaffMode={isStaffMode}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[240px]">
        {/* Admin Impersonation Banner (never rendered for real Staff users) */}
        {realUser?.role === 'Admin' && isSwitched && (
          <div className="sticky top-0 z-40 bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 shrink-0" />
              <span>
                Viewing as <strong>{currentUser.name}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeStaffTargets.length > 1 && (
                <select
                  aria-label="Switch to another staff"
                  value={currentUser.id}
                  disabled={switching}
                  onChange={(e) => handleSwitchStaff(e.target.value)}
                  className="px-2.5 py-1 rounded-md bg-white/90 text-slate-900 text-xs font-semibold border border-amber-700/20 focus:outline-none cursor-pointer"
                >
                  {activeStaffTargets.map((s) => (
                    <option key={s.id} value={s.id}>
                      Switch to: {s.name}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={switching}
                onClick={handleSwitchBack}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-950 text-white hover:bg-slate-800 text-xs font-semibold transition-colors disabled:opacity-60"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Admin</span>
              </button>
            </div>
          </div>
        )}

        {/* Topbar: #FFFFFF with #EBEDF5 border */}
        <Topbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          title={title}
          isStaffMode={isStaffMode}
        />

        {/* Global Toast for Phase 1 Notice (Positioned safely above bottom nav on mobile) */}
        {toast && (
          <div className="fixed bottom-20 left-4 right-4 sm:bottom-6 sm:right-6 sm:left-auto z-50 max-w-sm sm:w-full bg-[#12151C] lg:bg-white lg:dark:bg-[#151934] border border-white/[0.08] lg:border-[#EBEDF5] lg:dark:border-[#23284B] rounded-[16px] shadow-xl p-4 flex items-start gap-3 animate-in slide-in-from-bottom-5">
            <div className="p-1.5 rounded-full bg-[#B8F527]/15 lg:bg-[#F5F0FF] lg:dark:bg-[#743CF5]/20 text-[#B8F527] lg:text-[#743CF5] lg:dark:text-[#B47EFF] border border-[#B8F527]/30 lg:border-[#E9DDFF] lg:dark:border-[#743CF5]/30 mt-0.5 shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-white lg:text-[#17182D] lg:dark:text-[#F3F4F8] truncate">{toast.title}</h4>
              <p className="text-xs text-[#8E95A5] lg:text-[#73788D] lg:dark:text-[#9DA3BF] mt-0.5 leading-relaxed">{toast.message}</p>
            </div>
            <button
              onClick={clearToast}
              className="text-[#8E95A5] lg:text-[#8E92BC] lg:dark:text-[#73788D] hover:text-white lg:hover:text-[#17182D] lg:dark:hover:text-white p-1 shrink-0"
              aria-label="Close notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main page content with generous bottom clearance for mobile navigation */}
        <main className="crm-mobile-obsidian flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 sm:pb-20 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <BottomNav
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        isStaffMode={isStaffMode}
      />
    </div>
  );
};
