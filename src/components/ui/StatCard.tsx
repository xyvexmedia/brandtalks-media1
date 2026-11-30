import React from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { ArrowUpRight, ArrowDownRight, ArrowRight, LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  subtext?: string;
  badge?: string;
  icon: LucideIcon;
  iconBgColor?: string;
  iconColor?: string;
  cardBgColor?: string;
  cardBorderColor?: string;
  className?: string;
  href?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  change,
  isPositive = true,
  subtext,
  badge,
  icon: Icon,
  iconBgColor = 'bg-[#F5F0FF] dark:bg-[#743CF5]/20',
  iconColor = 'text-[#743CF5] dark:text-[#B47EFF]',
  cardBgColor = 'bg-white dark:bg-[#12152B]',
  cardBorderColor = 'border-[#EBEDF5] dark:border-[#23284B]',
  className,
  href,
  onClick,
}) => {
  const effectiveCardBg = cardBgColor.includes('dark:bg-')
    ? cardBgColor
    : `${cardBgColor} dark:bg-[#12152B]`;
  const effectiveCardBorder = cardBorderColor.includes('dark:border-')
    ? cardBorderColor
    : `${cardBorderColor} dark:border-[#23284B]`;
  const effectiveIconBg = iconBgColor.includes('dark:bg-')
    ? iconBgColor
    : `${iconBgColor} dark:bg-[#171B36]`;

  const cardContent = (
    <div
      onClick={onClick}
      className={clsx(
        'rounded-[16px] border p-3.5 sm:p-4 shadow-2xs transition-all flex flex-col justify-between min-w-0 h-full',
        href && 'cursor-pointer hover:border-[#C4B5FD] dark:hover:border-[#743CF5] hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0',
        effectiveCardBg,
        effectiveCardBorder,
        className
      )}
    >
      {/* Top Header: Label & Icon */}
      <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <span className="text-xs sm:text-[13px] font-semibold text-[#525866] dark:text-[#9DA3BF] leading-snug truncate" title={label}>
            {label}
          </span>
          {badge && (
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 shrink-0">
              {badge}
            </span>
          )}
        </div>
        <div className={clsx('w-8 h-8 sm:w-9 sm:h-9 rounded-xl shrink-0 flex items-center justify-center transition-colors', effectiveIconBg)}>
          <Icon className={clsx('w-4 h-4 sm:w-4.5 sm:h-4.5', iconColor)} />
        </div>
      </div>

      {/* Main Metric Value */}
      <div className="min-w-0 flex flex-col mt-0.5">
        <div
          className="text-xl sm:text-2xl font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight leading-tight whitespace-nowrap"
          title={String(value)}
        >
          {value}
        </div>

        {/* Bottom Row: Subtext / Change Badge & Optional Subtle Clickable "View" Arrow */}
        <div className="flex items-center justify-between gap-1.5 mt-2 min-w-0 pt-0.5">
          {change ? (
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span
                className={clsx(
                  'inline-flex items-center text-[11px] font-semibold px-1.5 py-0.2 rounded border shrink-0',
                  isPositive
                    ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60'
                    : 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60'
                )}
              >
                {isPositive ? (
                  <ArrowUpRight className="w-3 h-3 mr-0.5 stroke-[2.5]" />
                ) : (
                  <ArrowDownRight className="w-3 h-3 mr-0.5 stroke-[2.5]" />
                )}
                <span>{change}</span>
              </span>
              <span className="text-[11px] text-[#525866] dark:text-[#8E92BC] whitespace-nowrap">vs last month</span>
            </div>
          ) : subtext ? (
            <span className="text-[11px] text-[#525866] dark:text-[#8E92BC] truncate font-normal" title={subtext}>
              {subtext}
            </span>
          ) : (
            <div />
          )}

          {href && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#743CF5] dark:text-[#B47EFF] group-hover:translate-x-0.5 transition-transform shrink-0 ml-auto pl-1">
              <span>View</span>
              <ArrowRight className="w-3 h-3" />
            </span>
          )}
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block h-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#743CF5] focus-visible:ring-offset-2 rounded-[16px]"
      >
        {cardContent}
      </Link>
    );
  }

  return cardContent;
};
