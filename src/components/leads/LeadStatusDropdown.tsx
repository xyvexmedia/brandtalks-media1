"use client";

import React from 'react';
import { LeadStatus } from '@/types/crm';
import { ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';

interface LeadStatusDropdownProps {
  status: LeadStatus;
  onChange: (newStatus: LeadStatus) => void;
  className?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
}

const STATUS_CONFIG: Record<
  LeadStatus,
  {
    badgeClass: string;
    label: string;
  }
> = {
  'New': {
    badgeClass: 'bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] border-[#EDE5FF] dark:border-[#743CF5]/40 hover:bg-[#ECE3FF] dark:hover:bg-[#743CF5]/30',
    label: 'New',
  },
  'Contacted': {
    badgeClass: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-700/50 hover:bg-amber-100/80 dark:hover:bg-amber-950/60',
    label: 'Contacted',
  },
  'Interested': {
    badgeClass: 'bg-[#EFFBF5] dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-[#DCF6E8] dark:border-emerald-800/50 hover:bg-[#DCF6E7] dark:hover:bg-emerald-950/60',
    label: 'Interested',
  },
  'Follow Up': {
    badgeClass: 'bg-[#EFF6FF] dark:bg-blue-950/40 text-[#3B82F6] dark:text-blue-300 border-[#DBEAFE] dark:border-blue-800/50 hover:bg-[#E0EEFD] dark:hover:bg-blue-950/60',
    label: 'Follow Up',
  },
  'Not Interested': {
    badgeClass: 'bg-[#FFF1F4] dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-[#FFE0E6] dark:border-rose-800/50 hover:bg-[#FFE3E9] dark:hover:bg-rose-950/60',
    label: 'Not Interested',
  },
  'Success': {
    badgeClass: 'bg-[#EFFBF5] dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-[#DCF6E8] dark:border-emerald-800/50 hover:bg-[#DCF6E7] dark:hover:bg-emerald-950/60',
    label: 'Success',
  },
};

const ALL_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Interested',
  'Follow Up',
  'Not Interested',
  'Success',
];

export const LeadStatusDropdown: React.FC<LeadStatusDropdownProps> = ({
  status,
  onChange,
  className,
  disabled = false,
}) => {
  const currentConfig = STATUS_CONFIG[status] || {
    badgeClass: 'bg-slate-50 dark:bg-[#1E2347] text-[#73788D] dark:text-[#9DA3BF] border-[#EBEDF5] dark:border-[#272E54]',
    label: status,
  };

  return (
    <div
      className={clsx('relative inline-flex items-center group', className)}
      onClick={(e) => e.stopPropagation()}
    >
      <select
        value={status}
        disabled={disabled}
        aria-label={`Change status from ${status}`}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          e.stopPropagation();
          const next = e.target.value as LeadStatus;
          if (next !== status) {
            onChange(next);
          }
        }}
        className={clsx(
          'appearance-none pl-2.5 pr-6 py-1 text-xs font-semibold rounded-lg border tracking-tight cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 shadow-2xs select-none',
          currentConfig.badgeClass,
          disabled && 'opacity-60 cursor-not-allowed'
        )}
        title="Click to change status"
      >
        {ALL_STATUSES.map((st) => (
          <option
            key={st}
            value={st}
            className="bg-white dark:bg-[#151934] text-[#17182D] dark:text-[#F3F4F8] font-medium py-1.5"
          >
            {st}
          </option>
        ))}
      </select>
      <ChevronDown className="w-3 h-3 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity text-current" />
    </div>
  );
};
