"use client";

import React, { useState, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { NotificationCategory, NotificationItem } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import {
  Bell,
  CheckCheck,
  UserPlus,
  Building,
  Clock,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { clsx } from 'clsx';

export default function StaffNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useCrm();
  const [activeCategory, setActiveCategory] = useState<'All' | 'Leads' | 'Clients'>('All');

  // Staff sees Leads and Clients notifications
  const staffNotifs = useMemo(() => {
    return notifications.filter((n) => n.category === 'Leads' || n.category === 'Clients');
  }, [notifications]);

  const filteredNotifs = useMemo(() => {
    if (activeCategory === 'All') return staffNotifs;
    return staffNotifs.filter((n) => n.category === activeCategory);
  }, [staffNotifs, activeCategory]);

  const unreadCount = filteredNotifs.filter((n) => !n.read).length;

  return (
    <AppShell title="My Notifications" isStaffMode={true}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy tracking-tight">
            My Notifications
          </h2>
          <p className="text-xs sm:text-sm text-crm-slate mt-0.5">
            Prospect responses, client tasks, and follow-up alerts
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-crm-border bg-white text-xs font-semibold text-crm-navy hover:text-crm-primary hover:border-crm-primary transition-all shadow-xs self-start sm:self-auto"
          >
            <CheckCheck className="w-3.5 h-3.5 text-crm-primary" />
            <span>Mark all read ({unreadCount})</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 mb-4 no-scrollbar scroll-smooth -mx-1 px-1">
        {(['All', 'Leads', 'Clients'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={clsx(
              'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap border active:scale-95 shrink-0',
              activeCategory === cat
                ? 'bg-crm-primary text-white border-crm-primary shadow-xs'
                : 'bg-white text-crm-slate border-crm-border hover:bg-slate-50 hover:text-crm-navy'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-crm-border shadow-crm divide-y divide-crm-border/60 overflow-hidden">
        {filteredNotifs.map((item) => (
          <div
            key={item.id}
            onClick={() => markNotificationRead(item.id)}
            className={clsx(
              'p-3.5 sm:p-5 flex items-start justify-between gap-3 sm:gap-4 transition-colors cursor-pointer group',
              !item.read ? 'bg-blue-50/20 hover:bg-blue-50/40' : 'hover:bg-slate-50/70'
            )}
          >
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="w-9 h-9 rounded-full bg-blue-50 text-crm-primary flex items-center justify-center shrink-0 border border-blue-100">
                {item.category === 'Leads' ? <UserPlus className="w-4 h-4" /> : <Building className="w-4 h-4" />}
              </div>

              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4
                    className={clsx(
                      'text-xs sm:text-sm tracking-tight',
                      !item.read ? 'font-bold text-crm-navy' : 'font-medium text-slate-700'
                    )}
                  >
                    {item.title}
                  </h4>
                  <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-crm-slate leading-relaxed">{item.description}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0">
              <span className="text-[10px] sm:text-[11px] text-crm-slate whitespace-nowrap">
                {item.timestamp}
              </span>
              {!item.read && (
                <span className="w-2 h-2 rounded-full bg-crm-primary shrink-0" />
              )}
            </div>
          </div>
        ))}

        {filteredNotifs.length === 0 && (
          <div className="p-12 text-center text-crm-slate">
            <Bell className="w-8 h-8 text-crm-slate/40 mx-auto mb-2" />
            <p className="font-semibold text-crm-navy">No notifications found</p>
            <p className="text-xs text-crm-slate mt-1">You are up to date!</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
