"use client";

import React, { useState, useRef, useEffect } from 'react';
import { ClientStatus } from '@/types/crm';
import { ChevronDown, Check } from 'lucide-react';
import { clsx } from 'clsx';

interface ClientStatusDropdownProps {
  status: ClientStatus;
  onChange: (newStatus: ClientStatus) => void;
  className?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
}

interface StatusStyleConfig {
  badgeClass: string;
  dotColor: string;
  label: string;
}

const STATUS_CONFIG: Record<ClientStatus, StatusStyleConfig> = {
  'Active': {
    badgeClass: 'bg-[#EFFBF5] dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-[#DCF6E8] dark:border-emerald-800/50 hover:bg-[#DCF6E7] dark:hover:bg-emerald-950/60',
    dotColor: 'bg-emerald-500',
    label: 'Active',
  },
  'Processing': {
    badgeClass: 'bg-[#EFF6FF] dark:bg-blue-950/40 text-[#3B82F6] dark:text-blue-300 border-[#DBEAFE] dark:border-blue-800/50 hover:bg-[#E0EEFD] dark:hover:bg-blue-950/60',
    dotColor: 'bg-[#3B82F6]',
    label: 'Processing',
  },
  'Pending Payment': {
    badgeClass: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-700/50 hover:bg-amber-100/80 dark:hover:bg-amber-950/60',
    dotColor: 'bg-amber-500',
    label: 'Pending Payment',
  },
  'Pending': {
    badgeClass: 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-700/50 hover:bg-amber-100/80 dark:hover:bg-amber-950/60',
    dotColor: 'bg-amber-500',
    label: 'Pending',
  },
  'Inactive': {
    badgeClass: 'bg-[#FFF1F4] dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-[#FFE0E6] dark:border-rose-800/50 hover:bg-[#FFE3E9] dark:hover:bg-rose-950/60',
    dotColor: 'bg-rose-500',
    label: 'Inactive',
  },
};

const AVAILABLE_STATUSES: ClientStatus[] = [
  'Active',
  'Processing',
  'Pending Payment',
  'Inactive',
];

export const ClientStatusDropdown: React.FC<ClientStatusDropdownProps> = ({
  status,
  onChange,
  className,
  disabled = false,
  align = 'left',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentConfig = STATUS_CONFIG[status] || {
    badgeClass: 'bg-slate-50 text-[#73788D] border-[#EBEDF5]',
    dotColor: 'bg-slate-400',
    label: status,
  };

  // Close menu when clicking outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (newStatus: ClientStatus) => {
    if (newStatus !== status) {
      onChange(newStatus);
    }
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className={clsx('relative inline-flex items-center text-left select-none', className)}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Pill Button Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={clsx(
          'inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 text-xs font-semibold rounded-lg border tracking-tight cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 shadow-2xs group',
          currentConfig.badgeClass,
          isOpen && 'ring-2 ring-[#743CF5]/30',
          disabled && 'opacity-60 cursor-not-allowed'
        )}
        title="Click to edit status"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', currentConfig.dotColor)} />
        <span>{currentConfig.label}</span>
        <ChevronDown
          className={clsx(
            'w-3 h-3 text-[#73788D] dark:text-[#9DA3BF] transition-transform duration-150',
            isOpen ? 'rotate-180 text-[#17182D] dark:text-white' : 'group-hover:text-[#17182D] dark:group-hover:text-white'
          )}
        />
      </button>

      {/* Floating Menu Popover */}
      {isOpen && (
        <div
          className={clsx(
            'absolute top-full mt-1.5 z-50 min-w-[170px] bg-white dark:bg-[#151934] rounded-xl border border-[#EBEDF5] dark:border-[#272E54] shadow-lg py-1.5 animate-in fade-in zoom-in-95 duration-100',
            align === 'right' ? 'right-0' : 'left-0'
          )}
          role="listbox"
        >
          <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#73788D] dark:text-[#9DA3BF] border-b border-[#F1F3F9] dark:border-[#23284B] mb-1">
            Change Client Status
          </div>

          <div className="py-0.5 space-y-0.5">
            {AVAILABLE_STATUSES.map((st) => {
              const cfg = STATUS_CONFIG[st];
              const isSelected = st === status;

              return (
                <button
                  key={st}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect(st);
                  }}
                  className={clsx(
                    'w-full flex items-center justify-between px-3 py-1.5 text-xs text-left transition-colors',
                    isSelected
                      ? 'bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] font-bold'
                      : 'text-[#17182D] dark:text-[#F3F4F8] font-medium hover:bg-slate-50 dark:hover:bg-[#1C2142]'
                  )}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex items-center gap-2">
                    <span className={clsx('w-2 h-2 rounded-full shrink-0', cfg.dotColor)} />
                    <span>{cfg.label}</span>
                  </div>

                  {isSelected && <Check className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#B47EFF] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
