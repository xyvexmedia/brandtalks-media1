"use client";

import React, { useState, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { NotificationCategory, NotificationItem } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import {
  Bell,
  CreditCard,
  UserPlus,
  Building,
  Cpu,
  CheckCheck,
  AlertTriangle,
  Clock,
  FileText,
  UserCheck,
  Phone,
  CheckCircle,
} from 'lucide-react';
import { clsx } from 'clsx';

export default function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useCrm();
  const [activeCategory, setActiveCategory] = useState<NotificationCategory>('All');

  const categories: NotificationCategory[] = ['All', 'Payments', 'Leads', 'Clients', 'System'];

  const filteredNotifications = useMemo(() => {
    if (activeCategory === 'All') return notifications;
    return notifications.filter((n) => n.category === activeCategory);
  }, [notifications, activeCategory]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderNotifIcon = (item: NotificationItem) => {
    switch (item.type) {
      case 'due':
        return (
          <div className="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-100 dark:border-rose-900/40">
            <Bell className="w-4 h-4" />
          </div>
        );
      case 'overdue':
        return (
          <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-100 dark:border-amber-900/40">
            <AlertTriangle className="w-4 h-4" />
          </div>
        );
      case 'lead':
        return (
          <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/40">
            <UserPlus className="w-4 h-4" />
          </div>
        );
      case 'followup':
        return (
          <div className="w-9 h-9 rounded-full bg-purple-50 dark:bg-[#743CF5]/20 text-purple-600 dark:text-[#C49BFF] flex items-center justify-center shrink-0 border border-purple-100 dark:border-[#743CF5]/30">
            <Clock className="w-4 h-4" />
          </div>
        );
      case 'received':
        return (
          <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/40">
            <CreditCard className="w-4 h-4" />
          </div>
        );
      case 'client':
        return (
          <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/40 text-crm-primary dark:text-[#B47EFF] flex items-center justify-center shrink-0 border border-blue-100 dark:border-blue-900/40">
            <Building className="w-4 h-4" />
          </div>
        );
      case 'report':
        return (
          <div className="w-9 h-9 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900/40">
            <FileText className="w-4 h-4" />
          </div>
        );
      case 'status':
        return (
          <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-100 dark:border-amber-900/40">
            <CheckCircle className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#171B36] text-slate-600 dark:text-[#9DA3BF] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <AppShell title="Notifications">
      {/* Header and Mark All As Read */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">Notifications</h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            Real-time updates across leads, collections, and team actions
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-crm-border dark:border-[#23284B] bg-white dark:bg-[#12152B] text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] hover:text-crm-primary dark:hover:text-[#B47EFF] hover:border-crm-primary dark:hover:border-[#743CF5]/50 transition-all shadow-xs self-start sm:self-auto"
          >
            <CheckCheck className="w-3.5 h-3.5 text-crm-primary dark:text-[#B47EFF]" />
            <span>Mark all as read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Category Tabs: All, Payments, Leads, Clients, System */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 mb-4 no-scrollbar scroll-smooth -mx-1 px-1">
        {categories.map((cat) => {
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={clsx(
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap border active:scale-95 shrink-0',
                isActive
                  ? 'bg-crm-primary text-white border-crm-primary shadow-xs'
                  : 'bg-white dark:bg-[#12152B] text-crm-slate dark:text-[#9DA3BF] border-crm-border dark:border-[#23284B] hover:bg-slate-50 dark:hover:bg-[#1C2142] hover:text-crm-navy dark:hover:text-[#F3F4F8]'
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] shadow-crm divide-y divide-crm-border/60 dark:divide-[#23284B] overflow-hidden">
        {filteredNotifications.map((item) => (
          <div
            key={item.id}
            onClick={() => markNotificationRead(item.id)}
            className={clsx(
              'p-3.5 sm:p-5 flex items-start justify-between gap-3 sm:gap-4 transition-colors cursor-pointer group',
              !item.read ? 'bg-[#F9FAFB] dark:bg-[#151934] hover:bg-slate-100/70 dark:hover:bg-[#1C2142]' : 'hover:bg-slate-50/70 dark:hover:bg-[#171B36]/60'
            )}
          >
            <div className="flex items-start gap-3 flex-1 min-w-0">
              {renderNotifIcon(item)}

              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4
                    className={clsx(
                      'text-xs sm:text-sm tracking-tight',
                      !item.read ? 'font-bold text-[#17182D] dark:text-[#F3F4F8]' : 'font-medium text-[#73788D] dark:text-[#9DA3BF]'
                    )}
                  >
                    {item.title}
                  </h4>
                  <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-[#1C2142] text-[#73788D] dark:text-[#9DA3BF]">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] leading-relaxed">{item.description}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0">
              <span className="text-[10px] sm:text-[11px] text-[#73788D] dark:text-[#9DA3BF] whitespace-nowrap">
                {item.timestamp}
              </span>
              {!item.read && (
                <span
                  className="w-2 h-2 rounded-full bg-[#743CF5] shrink-0"
                  title="Unread notification"
                />
              )}
            </div>
          </div>
        ))}

        {filteredNotifications.length === 0 && (
          <div className="p-12 text-center text-crm-slate dark:text-[#9DA3BF]">
            <Bell className="w-8 h-8 text-crm-slate/40 dark:text-[#9DA3BF]/40 mx-auto mb-2" />
            <p className="font-semibold text-crm-navy dark:text-[#F3F4F8]">No notifications in this category</p>
            <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-1">You are all caught up!</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
