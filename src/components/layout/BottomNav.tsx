"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Building2,
  CheckSquare,
  Menu,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useCrm } from '@/context/CrmContext';

interface BottomNavProps {
  onToggleSidebar: () => void;
  isStaffMode?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  onToggleSidebar,
  isStaffMode = false,
}) => {
  const pathname = usePathname();
  const { leads, tasks, notifications } = useCrm();

  const unreadNotifCount = notifications.filter((n) => !n.read).length;
  const pendingTasksCount = tasks.filter((t) => t.status === 'Pending').length;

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

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-30 lg:hidden px-3 pb-[max(env(safe-area-inset-bottom),0.625rem)] pt-1 select-none pointer-events-none"
    >
      <div className="pointer-events-auto flex items-center justify-around max-w-lg mx-auto bg-white/95 dark:bg-[#12151C]/95 backdrop-blur-xl border border-[#EBEDF5] dark:border-white/[0.08] rounded-[24px] shadow-[0_10px_35px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_35px_rgba(0,0,0,0.7)] px-1.5 py-1.5">
        {items.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== '/dashboard' && item.href !== '/staff/dashboard' && pathname?.startsWith(item.href));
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

        {/* More / Menu Drawer Trigger */}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Open More Menu"
          className="flex flex-col items-center justify-center py-1.5 px-3 rounded-[18px] relative transition-all active:scale-95 min-w-[58px] min-h-[50px] text-[#73788D] hover:text-[#17182D] dark:text-white/65 dark:hover:text-white border border-transparent"
        >
          <div className="relative">
            <Menu className="w-5 h-5 stroke-[1.75]" />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#12151C]" />
            )}
          </div>
          <span className="text-[10px] mt-1 font-medium tracking-tight text-[#73788D] dark:text-white/65">
            More
          </span>
        </button>
      </div>
    </nav>
  );
};
