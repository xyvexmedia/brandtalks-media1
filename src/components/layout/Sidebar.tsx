import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Building2,
  CreditCard,
  BarChart3,
  Bell,
  Settings,
  CheckSquare,
  User,
  ShieldCheck,
  UserCheck,
  X,
  Repeat,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useCrm } from '@/context/CrmContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isStaffMode?: boolean;
  onOpenSwitcher?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, isStaffMode = false, onOpenSwitcher }) => {
  const pathname = usePathname();
  const { notifications, currentUser, canSwitchAccounts } = useCrm();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const adminNavItems = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Leads', href: '/leads', icon: Users },
    { label: 'Clients', href: '/clients', icon: Building2 },
    { label: 'Payments', href: '/payments', icon: CreditCard },
    { label: 'Reports', href: '/reports', icon: BarChart3 },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { label: 'Tasks', href: '/tasks', icon: CheckSquare },
    { label: 'Settings', href: '/settings', icon: Settings },
  ];

  const staffNavItems = [
    { label: 'My Dashboard', href: '/staff/dashboard', icon: LayoutDashboard },
    { label: 'My Leads', href: '/staff/leads', icon: Users },
    { label: 'My Clients', href: '/staff/clients', icon: Building2 },
    { label: 'My Tasks', href: '/staff/tasks', icon: CheckSquare },
    { label: 'Payments', href: '/staff/payments', icon: CreditCard },
    {
      label: 'My Notifications',
      href: '/staff/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { label: 'My Profile', href: '/staff/profile', icon: User },
  ];

  const navItems = isStaffMode ? staffNavItems : adminNavItems;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container: 280px mobile width, 240px desktop width, deep navy #0D102B, border #1B1E3F */}
      <aside
        className={clsx(
          'fixed top-0 bottom-0 left-0 z-40 w-[280px] lg:w-[240px] bg-[#0D102B] text-white border-r border-[#1B1E3F] flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 shadow-2xl',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand / Title Header with Official Logo */}
        <div className="h-16 px-5 border-b border-[#1B1E3F] flex items-center justify-between">
          <Link href={isStaffMode ? '/staff/dashboard' : '/dashboard'} className="flex flex-col gap-1">
            <img
              src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/brandtalks-white.png?v=2`}
              alt="Brandtalks Media"
              className="h-6 w-auto object-contain max-w-[105px]"
            />
            <div className="flex items-center gap-1 text-[9px] font-semibold">
              {isStaffMode ? (
                <span className="inline-flex items-center gap-0.5 text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-1.5 py-0.2 rounded">
                  <UserCheck className="w-2.5 h-2.5" /> Staff View
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-[#C49BFF] bg-[#241B4B] border border-[#482F8F] px-1.5 py-0.2 rounded">
                  <ShieldCheck className="w-2.5 h-2.5" /> Admin View
                </span>
              )}
            </div>
          </Link>

          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg text-[#8E92BC] hover:text-white hover:bg-[#1A1D3D] active:scale-95 transition-all min-w-[40px] min-h-[40px] flex items-center justify-center"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={clsx(
                  'flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all group min-h-[44px] active:scale-[0.98]',
                  isActive
                    ? 'bg-gradient-to-r from-[#743CF5] to-[#A65CFF] text-white font-semibold shadow-md shadow-[#743CF5]/30'
                    : 'text-white/85 hover:bg-[#1A1D3D] hover:text-white'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={clsx(
                      'w-4 h-4 sm:w-4.5 sm:h-4.5 transition-colors',
                      isActive ? 'text-white' : 'text-[#8E92BC] group-hover:text-white'
                    )}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge !== undefined && (
                  <span
                    className={clsx(
                      'px-1.5 py-0.5 text-[10px] font-bold rounded-full',
                      isActive
                        ? 'bg-white text-[#743CF5]'
                        : 'bg-[#743CF5] text-white'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Workspace Switcher Footer with generous bottom padding and safe-area support */}
        <div className="p-3.5 pb-[max(env(safe-area-inset-bottom),1.75rem)] border-t border-[#1B1E3F] bg-[#090C22]">
          {/* Signed-in account */}
          <div className="flex items-center gap-2.5 mb-2.5 px-1">
            <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-tr from-[#743CF5] to-[#A65CFF] text-white flex items-center justify-center font-bold text-xs">
              {currentUser.initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
              <div className="text-[10px] text-[#8E92BC]">{currentUser.role}</div>
            </div>
          </div>
          {canSwitchAccounts && (
            <button
              type="button"
              onClick={onOpenSwitcher}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-[#1A1D3D] hover:bg-[#252952] active:scale-95 text-white border border-[#2D3261] transition-all shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#743CF5] min-h-[42px]"
            >
              <Repeat className="w-3.5 h-3.5 text-emerald-400" />
              Switch Account
            </button>
          )}

          <div className={clsx('text-[10px] text-[#8E92BC]/70 text-center', (!isStaffMode || currentUser.role === 'Admin') && 'mt-2')}>
            Brandtalks Media CRM
          </div>
        </div>
      </aside>
    </>
  );
};
