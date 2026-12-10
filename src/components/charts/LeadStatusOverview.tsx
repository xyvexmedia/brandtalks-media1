"use client";

import React from 'react';
import { useCrm } from '@/context/CrmContext';
import { Lead, LeadStatus } from '@/types/crm';
import { Sparkles, PhoneCall, Star, Clock, XCircle, CheckCircle2, TrendingUp } from 'lucide-react';
import { clsx } from 'clsx';

interface StageMeta {
  status: LeadStatus;
  label: string;
  badgeLabel: string;
  badgeClass: string;
  barColor: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STAGES_META: StageMeta[] = [
  {
    status: 'New',
    label: 'New',
    badgeLabel: 'Incoming',
    badgeClass: 'bg-[#F5F0FF] text-[#743CF5] border-[#EDE5FF] dark:bg-[#743CF5]/20 dark:text-[#C49BFF] dark:border-[#743CF5]/40',
    barColor: '#743CF5', // Primary Purple
    icon: Sparkles,
  },
  {
    status: 'Contacted',
    label: 'Contacted',
    badgeLabel: 'In Progress',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
    barColor: '#3B82F6', // Blue
    icon: PhoneCall,
  },
  {
    status: 'Interested',
    label: 'Interested',
    badgeLabel: 'Warm',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/50',
    barColor: '#0EA5E9', // Sky
    icon: Star,
  },
  {
    status: 'Follow Up',
    label: 'Follow Up',
    badgeLabel: 'Action Required',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/50',
    barColor: '#F97316', // Orange
    icon: Clock,
  },
  {
    status: 'Not Interested',
    label: 'Not Interested',
    badgeLabel: 'Disqualified',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50',
    barColor: '#F43F5E', // Pink / Rose
    icon: XCircle,
  },
  {
    status: 'Success',
    label: 'Success',
    badgeLabel: 'Converted',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
    barColor: '#10B981', // Mint / Green
    icon: CheckCircle2,
  },
];

interface LeadStatusOverviewProps {
  leadsList?: Lead[];
}

export const LeadStatusOverview: React.FC<LeadStatusOverviewProps> = ({ leadsList }) => {
  const { leads: contextLeads } = useCrm();
  const leads = leadsList ?? contextLeads;

  // Calculate actual counts from existing demo records
  const totalLeads = leads.length || 1;

  // Compute stats for each stage
  const stageStats = STAGES_META.map((meta) => {
    const rawCount = leads.filter((l) => l.status === meta.status).length;
    const percentage = totalLeads > 0 ? Math.round((rawCount / totalLeads) * 100) : 0;
    const displayCount = rawCount;

    return {
      ...meta,
      rawCount,
      displayCount,
      percentage,
    };
  });

  const convertedCount = leads.filter((l) => l.status === 'Success').length;
  const conversionRate = Math.round((convertedCount / totalLeads) * 100);
  const activePipelineCount = leads.filter(
    (l) =>
      l.status === 'New' || l.status === 'Contacted' || l.status === 'Interested' || l.status === 'Follow Up'
  ).length;

  return (
    <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-6 shadow-2xs flex flex-col justify-between h-full min-w-0 transition-colors duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">
            Lead Status Overview
          </h3>
          <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
            Active pipeline distribution calculated from current records
          </p>
        </div>

        {/* Quick summary pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 border border-[#EDE5FF] dark:border-[#743CF5]/30 text-xs font-semibold text-[#743CF5] dark:text-[#B47EFF] self-start sm:self-auto">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>{conversionRate}% Conversion Rate</span>
        </div>
      </div>

      {/* Horizontal Bar Chart Rows */}
      <div className="space-y-4 py-1">
        {stageStats.map((stage) => {
          const barWidth = Math.max(stage.percentage, 8); // minimum 8% for visibility

          return (
            <div key={stage.status} className="space-y-1.5">
              {/* Row Label, Status Tag and Clear Numeric Value */}
              <div className="flex items-center justify-between text-xs min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: stage.barColor }}
                  />
                  <span className="font-semibold text-[#17182D] dark:text-[#F3F4F8]">{stage.label}</span>
                  {/* Semantic badge tag ensures meaning does not rely solely on color */}
                  <span
                    className={clsx(
                      'text-[10px] font-medium px-1.5 py-0.2 rounded border tracking-tight',
                      stage.badgeClass
                    )}
                  >
                    {stage.badgeLabel}
                  </span>
                </div>

                {/* Explicit numeric values and percentage */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold text-[#17182D] dark:text-[#F3F4F8]">{stage.displayCount}</span>
                  <span className="text-[#73788D] dark:text-[#9DA3BF] font-medium text-[11px]">
                    ({stage.percentage}%)
                  </span>
                </div>
              </div>

              {/* Progress Track & Bar */}
              <div className="h-3 w-full bg-[#F1F3F9] dark:bg-[#1C2142] rounded-full overflow-hidden flex">
                <div
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: stage.barColor,
                  }}
                  className="h-full rounded-full transition-all duration-500 shadow-2xs"
                  title={`${stage.label}: ${stage.displayCount} leads (${stage.percentage}%)`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer KPI Metrics */}
      <div className="mt-6 pt-4 border-t border-[#EBEDF5] dark:border-[#23284B] grid grid-cols-3 gap-3 text-center">
        <div>
          <div className="text-[11px] text-[#73788D] dark:text-[#9DA3BF]">Total Monitored</div>
          <div className="text-sm font-bold text-[#17182D] dark:text-[#F3F4F8] mt-0.5">
            {leads.length}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#73788D] dark:text-[#9DA3BF]">Active Pipeline</div>
          <div className="text-sm font-bold text-[#743CF5] dark:text-[#B47EFF] mt-0.5">
            {`${activePipelineCount} leads`}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#73788D] dark:text-[#9DA3BF]">Success (Won)</div>
          <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {`${convertedCount} leads`}
          </div>
        </div>
      </div>
    </div>
  );
};
