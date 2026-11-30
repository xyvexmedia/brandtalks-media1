"use client";

import React from 'react';
import { ChevronDown, TrendingUp } from 'lucide-react';

export const LeadGrowthChart: React.FC = () => {
  return (
    <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-6 shadow-2xs flex flex-col justify-between min-w-0 transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">Lead Growth Trend</h3>
          <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">Month-on-month pipeline expansion</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#743CF5] dark:text-[#B47EFF] bg-[#F5F0FF] dark:bg-[#743CF5]/20 border border-[#EDE5FF] dark:border-[#743CF5]/30 px-2.5 py-1 rounded-lg">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>+18.4% Growth</span>
          </div>
          <button className="flex items-center gap-1 text-xs text-[#73788D] dark:text-[#9DA3BF] border border-[#EBEDF5] dark:border-[#272E54] px-3 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1C2142] transition-colors">
            <span>Last 6 Months</span>
            <ChevronDown className="w-3 h-3 text-[#73788D] dark:text-[#9DA3BF]" />
          </button>
        </div>
      </div>

      <div className="relative w-full h-48 sm:h-56 mt-2">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 500 180" preserveAspectRatio="none">
          <defs>
            {/* Subtle purple area fill beneath line charts */}
            <linearGradient id="growthAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#743CF5" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#743CF5" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines and Y-axis labels */}
          <line x1="40" y1="20" x2="480" y2="20" stroke="#F1F3F9" className="dark:stroke-[#1E2347]" strokeWidth="1" />
          <text x="10" y="24" className="text-[10px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">300</text>

          <line x1="40" y1="65" x2="480" y2="65" stroke="#F1F3F9" className="dark:stroke-[#1E2347]" strokeWidth="1" />
          <text x="10" y="69" className="text-[10px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">200</text>

          <line x1="40" y1="110" x2="480" y2="110" stroke="#F1F3F9" className="dark:stroke-[#1E2347]" strokeWidth="1" />
          <text x="10" y="114" className="text-[10px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">100</text>

          <line x1="40" y1="155" x2="480" y2="155" stroke="#F1F3F9" className="dark:stroke-[#1E2347]" strokeWidth="1" />
          <text x="15" y="159" className="text-[10px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">0</text>

          {/* Gradient Area under curve */}
          <path
            d="M 60 140 Q 140 130, 220 120 T 380 75 T 460 42 L 460 155 L 60 155 Z"
            fill="url(#growthAreaGradient)"
          />

          {/* Smooth Line in Primary Purple #743CF5 */}
          <path
            d="M 60 140 Q 140 130, 220 120 T 380 75 T 460 42"
            fill="none"
            stroke="#743CF5"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Points on line */}
          <circle cx="60" cy="140" r="4" fill="#ffffff" stroke="#743CF5" strokeWidth="2.5" />
          <circle cx="140" cy="128" r="4" fill="#ffffff" stroke="#743CF5" strokeWidth="2.5" />
          <circle cx="220" cy="120" r="4" fill="#ffffff" stroke="#743CF5" strokeWidth="2.5" />
          <circle cx="300" cy="100" r="4" fill="#ffffff" stroke="#743CF5" strokeWidth="2.5" />
          <circle cx="380" cy="75" r="4" fill="#ffffff" stroke="#743CF5" strokeWidth="2.5" />
          <circle cx="460" cy="42" r="4.5" fill="#743CF5" stroke="#ffffff" strokeWidth="2" />

          {/* X-axis Month Labels */}
          <text x="50" y="172" className="text-[11px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">May</text>
          <text x="130" y="172" className="text-[11px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">Jun</text>
          <text x="210" y="172" className="text-[11px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">Jul</text>
          <text x="290" y="172" className="text-[11px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">Aug</text>
          <text x="370" y="172" className="text-[11px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans">Sep</text>
          <text x="445" y="172" className="text-[11px] fill-[#743CF5] dark:fill-[#B47EFF] font-bold font-sans">Oct</text>
        </svg>
      </div>
    </div>
  );
};
