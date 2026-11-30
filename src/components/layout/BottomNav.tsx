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
      className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-white/95 dark:bg-[#12152B]/95 backdrop-blur-md border-t border-[#EBEDF5] dark:border-[#23284B] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),0.625rem)] select-none transition-colors duration-200"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {items.map((item) => {
          const isActive =
            pathname === item.href || (item.href !== '/dashboard' && item.href !== '/staff/dashboard' && pathname?.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex flex-col items-center justify-center py-1 px-2.5 rounded-2xl relative transition-all active:scale-95 min-w-[56px] min-h-[48px]',
                isActive ? 'text-[#743CF5] dark:text-[#B47EFF]' : 'text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white'
              )}
            >
              <div
                className={clsx(
                  'relative p-1 rounded-xl transition-all',
                  isActive && 'bg-[#F5F0FF] dark:bg-[#743CF5]/20 shadow-xs'
                )}
              >
                <Icon
                  className={clsx(
                    'w-5 h-5 transition-transform',
                    isActive ? 'stroke-[2.4] scale-105' : 'stroke-[1.8]'
                  )}
                />
                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-1 px-1 min-w-[15px] h-[15px] rounded-full bg-[#743CF5] dark:bg-[#8E5CFF] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#12152B]">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span
                className={clsx(
                  'text-[10px] mt-0.5 tracking-tight transition-all font-medium',
                  isActive ? 'font-bold text-[#743CF5] dark:text-[#B47EFF]' : 'text-[#73788D] dark:text-[#9DA3BF]'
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
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-2xl relative transition-all active:scale-95 min-w-[56px] min-h-[48px] text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white"
        >
          <div className="relative p-1 rounded-xl">
            <Menu className="w-5 h-5 stroke-[1.8]" />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#12152B]" />
            )}
          </div>
          <span className="text-[10px] mt-0.5 font-medium tracking-tight text-[#73788D] dark:text-[#9DA3BF]">
            More
          </span>
        </button>
      </div>
    </nav>
  );
};
