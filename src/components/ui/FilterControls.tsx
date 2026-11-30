"use client";

import React from 'react';
import { Filter, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';

export interface FilterTabOption {
  key: string;
  label: string;
  count?: number | string;
  icon?: React.ReactNode;
}

interface FilterTabsProps {
  options: FilterTabOption[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
  variant?: 'cards' | 'pills';
}

export const FilterTabs: React.FC<FilterTabsProps> = ({
  options,
  activeKey,
  onChange,
  className,
  variant = 'cards',
}) => {
  if (variant === 'pills') {
    return (
      <div className={clsx('flex items-center gap-1.5 overflow-x-auto pb-1.5 text-xs sm:text-sm no-scrollbar scroll-smooth -mx-1 px-1', className)}>
        {options.map((opt) => {
          const isActive = activeKey === opt.key;
          return (
            <button
              key={opt.key}
              onClick={() => onChange(opt.key)}
              className={clsx(
                'px-3.5 py-1.5 rounded-full font-medium transition-all whitespace-nowrap border text-xs active:scale-95 shrink-0',
                isActive
                  ? 'bg-[#743CF5] text-white border-[#743CF5] shadow-xs'
                  : 'bg-white dark:bg-[#12152B] text-[#73788D] dark:text-[#9DA3BF] border-[#EBEDF5] dark:border-[#23284B] hover:bg-slate-50 dark:hover:bg-[#1C2142] hover:text-[#17182D] dark:hover:text-[#F3F4F8]'
              )}
            >
              <span>{opt.label}</span>
              {opt.count !== undefined && (
                <span
                  className={clsx(
                    'ml-1.5 text-[11px] font-semibold px-1.5 py-0.2 rounded-full',
                    isActive ? 'bg-white/20 text-white' : 'bg-[#F1F3F9] dark:bg-[#1C2142] text-[#73788D] dark:text-[#9DA3BF]'
                  )}
                >
                  {opt.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Card summary style
  const defaultGridCols =
    options.length <= 3
      ? 'grid-cols-2 sm:grid-cols-3'
      : options.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6';

  return (
    <div className={clsx('grid gap-2.5 sm:gap-4', defaultGridCols, className)}>
      {options.map((opt) => {
        const isActive = activeKey === opt.key;
        return (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            className={clsx(
              'flex flex-col items-center justify-center p-3 sm:p-4 rounded-[16px] border text-center transition-all bg-white dark:bg-[#12152B] min-w-0 active:scale-[0.98]',
              isActive
                ? 'border-[#743CF5] ring-2 ring-[#743CF5]/20 shadow-xs bg-[#F5F0FF]/60 dark:bg-[#743CF5]/20'
                : 'border-[#EBEDF5] dark:border-[#23284B] hover:border-[#743CF5]/40 hover:shadow-2xs hover:bg-slate-50/50 dark:hover:bg-[#181D3B]'
            )}
          >
            <div className="flex items-center gap-1.5 mb-1 min-w-0 max-w-full px-1">
              {opt.icon}
              <span className={clsx("text-[11px] sm:text-xs font-medium truncate", isActive ? "text-[#743CF5] dark:text-[#B47EFF] font-semibold" : "text-[#73788D] dark:text-[#9DA3BF]")}>
                {opt.label}
              </span>
            </div>
            <span className="text-lg sm:text-2xl font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">
              {opt.count ?? '-'}
            </span>
          </button>
        );
      })}
    </div>
  );
};

interface FilterButtonProps {
  label?: string;
  onClick?: () => void;
  isOpen?: boolean;
  activeCount?: number;
}

export const FilterButton: React.FC<FilterButtonProps> = ({
  label = 'Filter',
  onClick,
  isOpen = false,
  activeCount = 0,
}) => {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border bg-white dark:bg-[#12152B] transition-all shadow-2xs',
        isOpen || activeCount > 0
          ? 'border-[#743CF5] text-[#743CF5] dark:text-[#B47EFF] bg-[#F5F0FF] dark:bg-[#743CF5]/20'
          : 'border-[#EBEDF5] dark:border-[#23284B] text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-[#1C2142]'
      )}
    >
      <Filter className="w-3.5 h-3.5" />
      <span>{label}</span>
      {activeCount > 0 && (
        <span className="w-4 h-4 rounded-full bg-[#743CF5] text-white text-[10px] flex items-center justify-center font-bold">
          {activeCount}
        </span>
      )}
      <ChevronDown className={clsx('w-3.5 h-3.5 transition-transform', isOpen && 'rotate-180')} />
    </button>
  );
};
