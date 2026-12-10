"use client";

import React, { useState, useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { clsx } from 'clsx';

export type DatePreset = 'all' | 'today' | '7days' | '30days' | 'custom';

export interface DateFilterState {
  preset: DatePreset;
  fromDate: string;
  toDate: string;
}

export function getLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysAgoIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalIsoDate(d);
}

export function normalizeToIsoDate(dateStr?: string | null): string | null {
  if (!dateStr || !dateStr.trim()) return null;
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return getLocalIsoDate(parsed);
}

export function useDateRangeFilter(defaultPreset: DatePreset = 'all') {
  const todayIso = useMemo(() => getLocalIsoDate(), []);
  const monthStartIso = useMemo(() => `${todayIso.slice(0, 8)}01`, [todayIso]);

  const [filter, setFilter] = useState<DateFilterState>({
    preset: defaultPreset,
    fromDate: monthStartIso,
    toDate: todayIso,
  });

  const matchesDate = (isoDate?: string | null): boolean => {
    if (filter.preset === 'all') return true;
    const normalized = normalizeToIsoDate(isoDate);
    if (!normalized) return false;
    if (filter.preset === 'today') return normalized === todayIso;
    if (filter.preset === '7days') {
      return normalized >= getDaysAgoIso(6) && normalized <= todayIso;
    }
    if (filter.preset === '30days') {
      return normalized >= getDaysAgoIso(29) && normalized <= todayIso;
    }
    if (filter.preset === 'custom') {
      const start = filter.fromDate && filter.toDate && filter.fromDate > filter.toDate
        ? filter.toDate
        : filter.fromDate;
      const end = filter.fromDate && filter.toDate && filter.fromDate > filter.toDate
        ? filter.fromDate
        : filter.toDate;
      if (start && normalized < start) return false;
      if (end && normalized > end) return false;
      return true;
    }
    return true;
  };

  const periodLabel =
    filter.preset === 'all'
      ? 'All Time'
      : filter.preset === 'today'
      ? `Today (${todayIso})`
      : filter.preset === '7days'
      ? 'Last 7 Days'
      : filter.preset === '30days'
      ? 'Last 30 Days'
      : `${filter.fromDate || '...'} → ${filter.toDate || '...'}`;

  return { filter, setFilter, matchesDate, periodLabel, todayIso };
}

interface DateRangeFilterProps {
  value: DateFilterState;
  onChange: (next: DateFilterState) => void;
  className?: string;
}

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  value,
  onChange,
  className,
}) => {
  return (
    <div className={clsx('flex flex-wrap items-center gap-2', className)}>
      <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-white dark:bg-[#12151C] lg:dark:bg-[#12152B] border border-[#EBEDF5] dark:border-white/[0.08] lg:dark:border-[#23284B] shadow-2xs">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'today', label: 'Today' },
            { id: '7days', label: '7 Days' },
            { id: '30days', label: '30 Days' },
            { id: 'custom', label: 'Custom' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange({ ...value, preset: opt.id })}
            className={clsx(
              'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
              value.preset === opt.id
                ? 'bg-[#743CF5] text-white shadow-xs dark:bg-[#B8F527] dark:text-[#080A0F] lg:dark:bg-[#743CF5] lg:dark:text-white'
                : 'text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {value.preset === 'custom' && (
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl border border-[#743CF5]/40 dark:border-[#B8F527]/40 lg:dark:border-[#743CF5]/40 bg-white dark:bg-[#12151C] lg:dark:bg-[#12152B] text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8] shadow-2xs">
          <Calendar className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#B8F527] lg:dark:text-[#B47EFF] shrink-0" />
          <label className="inline-flex items-center gap-1.5">
            <span className="text-[11px] text-[#73788D] dark:text-[#9DA3BF]">From</span>
            <input
              type="date"
              aria-label="From date"
              value={value.fromDate}
              onChange={(e) => onChange({ ...value, fromDate: e.target.value })}
              className="bg-transparent text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8] focus:outline-none cursor-pointer"
            />
          </label>
          <span className="text-[#73788D] dark:text-[#9DA3BF]">→</span>
          <label className="inline-flex items-center gap-1.5">
            <span className="text-[11px] text-[#73788D] dark:text-[#9DA3BF]">To</span>
            <input
              type="date"
              aria-label="To date"
              value={value.toDate}
              onChange={(e) => onChange({ ...value, toDate: e.target.value })}
              className="bg-transparent text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8] focus:outline-none cursor-pointer"
            />
          </label>
        </div>
      )}
    </div>
  );
};
