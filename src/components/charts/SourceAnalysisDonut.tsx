"use client";

import React from 'react';
import { useCrm } from '@/context/CrmContext';
import { Lead } from '@/types/crm';

interface SourceSlice {
  label: string;
  count: number;
  percentage: number;
  color: string;
}

const SOURCE_COLORS: Record<string, string> = {
  'Website': '#743CF5', // Purple (Main)
  'Social': '#10B981',  // Mint
  'Referral': '#3B82F6',// Blue
  'Ads': '#F97316',     // Orange
  'Others': '#F43F5E',  // Pink
};

interface SourceAnalysisDonutProps {
  leadsList?: Lead[];
}

export const SourceAnalysisDonut: React.FC<SourceAnalysisDonutProps> = ({ leadsList }) => {
  const { leads: defaultLeads } = useCrm();
  const leads = leadsList ?? defaultLeads;
  const totalLeads = leads.length || 1;

  // Calculate actual source counts dynamically from live leads
  const categories = ['Website', 'Social', 'Referral', 'Ads', 'Others'];
  const sources: SourceSlice[] = categories.map((cat) => {
    const count = leads.filter((l) => (l.source || 'Website') === cat).length;
    const percentage = Math.round((count / totalLeads) * 100);
    return {
      label: cat,
      count,
      percentage,
      color: SOURCE_COLORS[cat] || '#743CF5',
    };
  });

  // Find the top channel dynamically
  const sorted = [...sources].sort((a, b) => b.count - a.count);
  const topChannel = sorted[0]?.count > 0 ? sorted[0] : sources[0];

  const radius = 55;
  const circumference = 2 * Math.PI * radius;
  let accumulatedPercent = 0;

  return (
    <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-6 shadow-2xs flex flex-col justify-between h-full min-w-0 transition-colors duration-200">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">Source Analysis</h3>
          <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">Calculated from {leads.length} recorded leads</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-3">
        {/* Donut SVG */}
        <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#F1F3F9"
              className="dark:stroke-[#1C2142]"
              strokeWidth="16"
            />
            {sources.map((slice) => {
              const strokeDasharray = `${(slice.percentage / 100) * circumference} ${circumference}`;
              const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
              accumulatedPercent += slice.percentage;

              return (
                <circle
                  key={slice.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth="16"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300 hover:opacity-85"
                />
              );
            })}
          </svg>

          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">{topChannel.percentage}%</span>
            <span className="text-[10px] uppercase font-semibold text-[#73788D] dark:text-[#9DA3BF] tracking-wider truncate max-w-[80px]">
              {topChannel.label}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-2.5 min-w-[140px] w-full sm:w-auto">
          {sources.map((slice) => (
            <div key={slice.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-[#73788D] dark:text-[#9DA3BF] font-medium truncate">{slice.label}</span>
              </div>
              <div className="flex items-center gap-1.5 ml-3 shrink-0">
                <span className="text-[#73788D] dark:text-[#8E92BC] text-[11px]">({slice.count})</span>
                <span className="font-bold text-[#17182D] dark:text-[#F3F4F8]">{slice.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#EBEDF5] dark:border-[#23284B] text-xs text-[#73788D] dark:text-[#9DA3BF] flex justify-between items-center">
        <span>Top Channel: <strong className="text-[#17182D] dark:text-[#F3F4F8]">{topChannel.label}</strong></span>
        <span>Tracked: <strong className="text-[#743CF5] dark:text-[#B47EFF] font-semibold">{leads.length} Leads</strong></span>
      </div>
    </div>
  );
};
