"use client";

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { useCrm } from '@/context/CrmContext';
import { bucketByMonth, formatRupeeShort } from '@/lib/chart-utils';
import { MonthlyBarChart } from './MonthlyBarChart';

interface StaffPerformanceChartProps {
  staffName?: string;
  staffId?: string;
  // Kept for compatibility with existing callers; figures are computed from real data.
  totalLeads?: number;
  closedProjects?: number;
  scheduledMeetings?: number;
}

type Mode = 'leads' | 'won' | 'revenue';

/** Per-staff monthly performance, computed from that staff member's own records. */
export const StaffPerformanceChart: React.FC<StaffPerformanceChartProps> = ({
  staffName = 'Staff Member',
  staffId,
}) => {
  const { leads, payments, currentUser } = useCrm();
  const id = staffId || currentUser.id;
  const [mode, setMode] = useState<Mode>('leads');

  const myLeads = leads.filter((l) => l.assignedStaffId === id);
  const myPaid = payments.filter((p) => p.assignedStaffId === id && p.status === 'Paid');

  const config = {
    leads: {
      subtitle: `Leads assigned to ${staffName} per month`,
      data: bucketByMonth(myLeads, (l) => l.date),
      format: (n: number) => String(n),
      empty: 'No leads yet',
    },
    won: {
      subtitle: `Leads converted (Success) by ${staffName} per month`,
      data: bucketByMonth(
        myLeads.filter((l) => l.status === 'Success'),
        (l) => l.date
      ),
      format: (n: number) => String(n),
      empty: 'No converted leads yet',
    },
    revenue: {
      subtitle: `Payments received on ${staffName}'s accounts per month`,
      data: bucketByMonth(myPaid, (p) => p.date, (p) => p.amount),
      format: formatRupeeShort,
      empty: 'No payments received yet',
    },
  }[mode];

  const tabs: { key: Mode; label: string }[] = [
    { key: 'leads', label: 'Leads' },
    { key: 'won', label: 'Won' },
    { key: 'revenue', label: 'Revenue' },
  ];

  return (
    <div className="mb-6">
      <MonthlyBarChart
        title="My Performance"
        subtitle={config.subtitle}
        data={config.data}
        formatValue={config.format}
        emptyText={config.empty}
        headerRight={
          <div className="flex items-center p-0.5 rounded-lg border border-[#EBEDF5] dark:border-[#272E54] bg-[#F8F9FD] dark:bg-[#171B36] shrink-0">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setMode(t.key)}
                className={clsx(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors',
                  mode === t.key
                    ? 'bg-white dark:bg-[#1E2347] text-[#743CF5] dark:text-[#B47EFF] shadow-2xs'
                    : 'text-[#73788D] dark:text-[#9DA3BF]'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
};
