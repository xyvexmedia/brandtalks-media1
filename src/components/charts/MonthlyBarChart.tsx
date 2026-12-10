"use client";

import React from 'react';
import type { MonthBucket } from '@/lib/chart-utils';

interface MonthlyBarChartProps {
  title: string;
  subtitle: string;
  data: MonthBucket[];
  formatValue?: (n: number) => string;
  emptyText?: string;
  headerRight?: React.ReactNode;
}

/** Simple monthly bar chart driven entirely by the data passed in. */
export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({
  title,
  subtitle,
  data,
  formatValue = (n) => String(n),
  emptyText = 'No data yet',
  headerRight,
}) => {
  const max = Math.max(0, ...data.map((d) => d.value));
  const total = data.reduce((a, d) => a + d.value, 0);

  return (
    <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-4 sm:p-5 shadow-2xs transition-colors duration-200 min-w-0">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">{title}</h3>
          <p className="text-xs text-[#73788D] dark:text-[#9DA3BF]">{subtitle}</p>
        </div>
        {headerRight}
      </div>

      <div className="relative w-full h-52 sm:h-56">
        {total === 0 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center text-xs text-[#73788D] dark:text-[#9DA3BF]">
            {emptyText}
          </div>
        )}
        <div className="h-full flex items-end justify-between gap-2 sm:gap-5 pb-6 border-b border-[#EBEDF5] dark:border-[#23284B]">
          {data.map((item) => {
            const height = max > 0 ? Math.max((item.value / max) * 100, item.value > 0 ? 4 : 0) : 0;
            return (
              <div key={item.key} className="relative flex-1 flex flex-col items-center h-full justify-end group">
                {item.value > 0 && (
                  <div className="text-[10px] font-semibold text-[#743CF5] dark:text-[#B47EFF] mb-1 whitespace-nowrap">
                    {formatValue(item.value)}
                  </div>
                )}
                <div
                  style={{ height: `${height}%` }}
                  className="w-full max-w-[38px] bg-gradient-to-t from-[#743CF5] to-[#A65CFF] rounded-t-md transition-all"
                />
                <span className="absolute -bottom-5 text-[10px] text-[#73788D] dark:text-[#9DA3BF] font-medium">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
