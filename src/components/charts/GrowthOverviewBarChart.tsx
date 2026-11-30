import React from 'react';
import { ChevronDown } from 'lucide-react';

const MONTH_DATA = [
  { month: 'Jan', amount: 160000, label: '₹1.6L' },
  { month: 'Feb', amount: 210000, label: '₹2.1L' },
  { month: 'Mar', amount: 260000, label: '₹2.6L' },
  { month: 'Apr', amount: 290000, label: '₹2.9L' },
  { month: 'May', amount: 320000, label: '₹3.2L' },
  { month: 'Jun', amount: 350000, label: '₹3.5L' },
];

export const GrowthOverviewBarChart: React.FC = () => {
  const maxVal = 400000;

  return (
    <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-4 sm:p-5 shadow-2xs transition-colors duration-200">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">Growth Overview</h3>
          <p className="text-xs text-[#73788D] dark:text-[#9DA3BF]">Monthly revenue performance</p>
        </div>
        <button className="flex items-center gap-1 text-xs text-[#73788D] dark:text-[#9DA3BF] border border-[#EBEDF5] dark:border-[#272E54] px-2.5 py-1 rounded-md hover:bg-slate-50 dark:hover:bg-[#1C2142] transition-colors">
          <span>Revenue</span>
          <ChevronDown className="w-3 h-3 text-[#73788D] dark:text-[#9DA3BF]" />
        </button>
      </div>

      <div className="relative w-full h-52 sm:h-56 pt-4">
        {/* Y Axis Grid lines */}
        <div className="absolute inset-x-8 sm:inset-x-10 inset-y-4 flex flex-col justify-between pointer-events-none">
          <div className="border-b border-[#F1F3F9] dark:border-[#1E2347] flex items-center justify-between">
            <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] -ml-8">400K</span>
          </div>
          <div className="border-b border-[#F1F3F9] dark:border-[#1E2347] flex items-center justify-between">
            <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] -ml-8">300K</span>
          </div>
          <div className="border-b border-[#F1F3F9] dark:border-[#1E2347] flex items-center justify-between">
            <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] -ml-8">200K</span>
          </div>
          <div className="border-b border-[#F1F3F9] dark:border-[#1E2347] flex items-center justify-between">
            <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] -ml-8">100K</span>
          </div>
          <div className="border-b border-[#EBEDF5] dark:border-[#23284B] flex items-center justify-between">
            <span className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] -ml-8">0</span>
          </div>
        </div>

        {/* Bars Container */}
        <div className="h-full pl-8 sm:pl-10 pr-2 pb-6 flex items-end justify-between gap-2 sm:gap-6">
          {MONTH_DATA.map((item) => {
            const heightPercent = (item.amount / maxVal) * 100;
            return (
              <div key={item.month} className="flex-1 flex flex-col items-center h-full justify-end group">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-semibold text-[#743CF5] dark:text-[#B47EFF] bg-[#F5F0FF] dark:bg-[#743CF5]/20 border border-[#EDE5FF] dark:border-[#743CF5]/30 px-1.5 py-0.5 rounded mb-1 shadow-xs whitespace-nowrap">
                  {item.label}
                </div>
                <div
                  style={{ height: `${heightPercent}%` }}
                  className="w-full max-w-[38px] bg-gradient-to-t from-[#743CF5] to-[#A65CFF] rounded-t-md hover:from-[#6229EE] hover:to-[#9647FF] transition-all shadow-xs cursor-pointer"
                />
                <span className="text-[11px] font-medium text-[#73788D] dark:text-[#9DA3BF] mt-2">{item.month}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
