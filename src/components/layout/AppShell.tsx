"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { BottomNav } from './BottomNav';
import { AccountSwitcher } from './AccountSwitcher';
import { useCrm } from '@/context/CrmContext';
import { AlertCircle, X, ShieldCheck } from 'lucide-react';

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
  isStaffMode?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({ children, title, isStaffMode = false }) => {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const { currentUser, isAuthenticated, authLoaded, toast, clearToast, adminUser, switchBackToAdmin } =
    useCrm();

  const isUnauthorizedAdminAccess = isAuthenticated && !isStaffMode && currentUser.role !== 'Admin';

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

  const openSwitcher = () => {
    setSidebarOpen(false);
    setSwitcherOpen(true);
  };

  if (!authLoaded || !isAuthenticated || isUnauthorizedAdminAccess) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0B0D1E] text-[#17182D] dark:text-[#F3F4F8] flex transition-colors duration-200">
      {/* Sidebar Navigation: 240px */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isStaffMode={isStaffMode}
        onOpenSwitcher={openSwitcher}
      />

      <AccountSwitcher open={switcherOpen} onClose={() => setSwitcherOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[240px]">
        {/* Topbar: #FFFFFF with #EBEDF5 border */}
        <Topbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          title={title}
          isStaffMode={isStaffMode}
          onOpenSwitcher={openSwitcher}
        />

        {/* Banner while an admin is inside a staff account */}
        {adminUser && (
          <div className="sticky top-16 z-20 flex items-center justify-between gap-2 px-3.5 sm:px-6 py-2 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-800 text-xs">
            <span className="text-emerald-800 dark:text-emerald-300 truncate">
              Viewing as <b>{currentUser.name}</b>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={openSwitcher}
                className="px-2.5 py-1.5 rounded-lg font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
              >
                Switch
              </button>
              <button
                onClick={() => {
                  switchBackToAdmin();
                  router.push('/dashboard');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold bg-white dark:bg-[#151934] text-[#743CF5] dark:text-[#B47EFF] border border-emerald-200 dark:border-emerald-800"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Back to Admin
              </button>
            </div>
          </div>
        )}

        {/* Global Toast for Phase 1 Notice (Positioned safely above bottom nav on mobile) */}
        {toast && (
          <div className="fixed bottom-20 left-4 right-4 sm:bottom-6 sm:right-6 sm:left-auto z-50 max-w-sm sm:w-full bg-white dark:bg-[#151934] border border-[#EBEDF5] dark:border-[#23284B] rounded-[16px] shadow-xl p-4 flex items-start gap-3 animate-in slide-in-from-bottom-5">
            <div className="p-1.5 rounded-full bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] border border-[#E9DDFF] dark:border-[#743CF5]/30 mt-0.5 shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-bold text-[#17182D] dark:text-[#F3F4F8] truncate">{toast.title}</h4>
              <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5 leading-relaxed">{toast.message}</p>
            </div>
            <button
              onClick={clearToast}
              className="text-[#8E92BC] dark:text-[#73788D] hover:text-[#17182D] dark:hover:text-white p-1 shrink-0"
              aria-label="Close notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main page content with generous bottom clearance for mobile navigation */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 sm:pb-20 lg:pb-8">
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
