"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Menu,
  Search,
  Bell,
  CheckCircle2,
  RotateCcw,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
} from 'lucide-react';
import { useCrm } from '@/context/CrmContext';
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
    setCurrentUser,
    staffList,
    notifications,
    resetToInitialDemo,
    showBackendNotice,
    theme,
    toggleTheme,
  } = useCrm();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifPreview, setShowNotifPreview] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 h-16 bg-white dark:bg-[#12152B] border-b border-[#EBEDF5] dark:border-[#23284B] px-4 sm:px-6 flex items-center justify-between shadow-2xs transition-colors duration-200">
      {/* Left: Sidebar toggle & Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 -ml-2 rounded-lg text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1C2142] transition-colors lg:hidden"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile Brand Logo */}
        <Link href={isStaffMode ? '/staff/dashboard' : '/dashboard'} className="lg:hidden flex items-center mr-1">
          <img
            src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/brandtalks-black.png?v=2`}
            alt="Brandtalks Media"
            className="h-4.5 w-auto object-contain max-w-[85px] dark:hidden"
          />
          <img
            src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/brandtalks-white.png?v=2`}
            alt="Brandtalks Media"
            className="h-4.5 w-auto object-contain max-w-[85px] hidden dark:block"
          />
        </Link>

        {/* Topbar Breadcrumb: keeps only 1 main Dashboard heading on page */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#73788D] dark:text-[#9DA3BF]">
          <Link
            href={isStaffMode ? '/staff/dashboard' : '/dashboard'}
            className="hover:text-[#743CF5] dark:hover:text-[#B47EFF] transition-colors font-medium text-[#73788D] dark:text-[#9DA3BF]"
          >
            {isStaffMode ? 'Staff Portal' : 'CRM'}
          </Link>
          <span className="text-[#CBD5E1] dark:text-[#3B4268]">/</span>
          <span className="font-semibold text-[#17182D] dark:text-[#F3F4F8]">{title || 'Dashboard'}</span>
        </nav>

        {/* Global Demo Alert Pill: visible but visually secondary */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8F9FD] dark:bg-[#181D3B] border border-[#EBEDF5] dark:border-[#272E54] text-[11px] font-medium text-[#73788D] dark:text-[#9DA3BF] ml-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#743CF5] dark:bg-[#A65CFF] animate-pulse" />
          <span>Demo Data • Resets on reload</span>
        </div>
      </div>

      {/* Right controls: Theme Toggle, Search, Notifications, Profile Avatar */}
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#1C2142] transition-all min-w-[36px] min-h-[36px] flex items-center justify-center border border-transparent dark:border-[#272E54]"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Dark Mode"
        >
          {theme === 'dark' ? (
            <Sun className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-amber-400 animate-in spin-in-180 duration-200" />
          ) : (
            <Moon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#5F30C8] animate-in spin-in-180 duration-200" />
          )}
        </button>

        {/* Quick Search Trigger */}
        <button
          onClick={() => showBackendNotice('Global Search API')}
          className="p-2 rounded-xl text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#1C2142] transition-colors"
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
            className="p-2 rounded-xl text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#1C2142] transition-colors relative active:scale-95 min-w-[36px] min-h-[36px] flex items-center justify-center"
            title="Notifications"
          >
            <Bell className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#12152B]" />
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

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifPreview(false);
            }}
            className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-[#743CF5]/20 transition-all active:scale-95"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#743CF5] to-[#A65CFF] text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {currentUser.initials}
            </div>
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

                {/* Role Switcher Demo */}
                <div className="p-2 border-b border-[#EBEDF5] dark:border-[#23284B]">
                  <p className="text-[10px] font-bold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider mb-1.5">
                    Simulate Persona
                  </p>
                  <div className="space-y-1">
                    {staffList.slice(0, 2).map((staff) => (
                      <button
                        key={staff.id}
                        onClick={() => {
                          setCurrentUser(staff);
                          setShowProfileMenu(false);
                          if (staff.role === 'Admin') {
                            router.push('/dashboard');
                          } else {
                            router.push('/staff/dashboard');
                          }
                        }}
                        className={clsx(
                          'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors',
                          currentUser.id === staff.id
                            ? 'bg-gradient-to-r from-[#743CF5] to-[#A65CFF] text-white font-bold shadow-xs'
                            : 'hover:bg-slate-50 dark:hover:bg-[#1E2347] text-[#17182D] dark:text-[#F3F4F8]'
                        )}
                      >
                        <span>{staff.name} ({staff.role})</span>
                        {currentUser.id === staff.id && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="p-1 space-y-0.5 text-xs">
                  <button
                    onClick={() => {
                      resetToInitialDemo();
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1E2347] transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Demo State</span>
                  </button>
                  <Link
                    href="/login"
                    onClick={() => setShowProfileMenu(false)}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out / Switch Demo</span>
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
