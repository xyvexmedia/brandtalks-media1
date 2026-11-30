"use client";

import React, { useState } from 'react';
import {
  TrendingUp,
  Award,
  Target,
  Zap,
  BarChart3,
  Calendar,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { clsx } from 'clsx';

interface StaffPerformanceChartProps {
  staffName?: string;
  totalLeads?: number;
  closedProjects?: number;
  scheduledMeetings?: number;
}

type MetricMode = 'deals' | 'revenue' | 'conversion';
type TimeRange = 'weekly' | 'monthly';

export const StaffPerformanceChart: React.FC<StaffPerformanceChartProps> = ({
  staffName = 'Staff Member',
  totalLeads = 12,
  closedProjects = 6,
  scheduledMeetings = 3,
}) => {
  const [metricMode, setMetricMode] = useState<MetricMode>('deals');
  const [timeRange, setTimeRange] = useState<TimeRange>('monthly');

  const xLabels =
    timeRange === 'weekly'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];

  // Metric series data for both Monthly and Weekly views
  const dataConfig: Record<
    TimeRange,
    Record<
      MetricMode,
      {
        title: string;
        unit: string;
        currentValue: string;
        subCycle: string;
        growth: string;
        points: number[];
        yLabels: string[];
        maxVal: number;
        formatPoint: (val: number) => string;
        color: string;
        gradientId: string;
      }
    >
  > = {
    monthly: {
      deals: {
        title: 'Monthly Deals & Projects Closed',
        unit: 'Deals',
        currentValue: `${closedProjects || 6} Closed`,
        subCycle: 'in current cycle (Oct 2026)',
        growth: '+28.5% vs last month',
        points: [2, 3, 4, 3, 5, Math.max(closedProjects, 6)],
        yLabels: ['8', '6', '4', '2', '0'],
        maxVal: 8,
        formatPoint: (val) => `${val} Deals`,
        color: '#743CF5',
        gradientId: 'perfDealsMonthlyGradient',
      },
      revenue: {
        title: 'Monthly Project Value Generated',
        unit: 'Lakhs (₹)',
        currentValue: '₹3.85 Lakhs',
        subCycle: 'in current cycle (Oct 2026)',
        growth: '+19.2% vs last month',
        points: [1.2, 1.8, 2.4, 2.1, 3.2, 3.85],
        yLabels: ['₹5L', '₹3.75L', '₹2.5L', '₹1.25L', '₹0'],
        maxVal: 5,
        formatPoint: (val) => `₹${val}L`,
        color: '#10B981',
        gradientId: 'perfRevenueMonthlyGradient',
      },
      conversion: {
        title: 'Monthly Lead Win Rate',
        unit: '%',
        currentValue: '78.4%',
        subCycle: 'in current cycle (Oct 2026)',
        growth: '+14.6% vs last month',
        points: [52, 58, 64, 61, 72, 78.4],
        yLabels: ['100%', '75%', '50%', '25%', '0%'],
        maxVal: 100,
        formatPoint: (val) => `${val}%`,
        color: '#3B82F6',
        gradientId: 'perfConversionMonthlyGradient',
      },
    },
    weekly: {
      deals: {
        title: 'Daily Deals Closed (Current Week)',
        unit: 'Deals',
        currentValue: '3 Deals this week',
        subCycle: 'for week of Oct 13 - Oct 19, 2026',
        growth: '+18.2% vs last week',
        points: [1, 0, 2, 1, 2, 1],
        yLabels: ['3', '2.25', '1.5', '0.75', '0'],
        maxVal: 3,
        formatPoint: (val) => `${val} Deals`,
        color: '#743CF5',
        gradientId: 'perfDealsWeeklyGradient',
      },
      revenue: {
        title: 'Daily Revenue Pace (Current Week)',
        unit: 'Thousands (₹)',
        currentValue: '₹1.15 Lakhs',
        subCycle: 'for week of Oct 13 - Oct 19, 2026',
        growth: '+12.4% vs last week',
        points: [25, 10, 45, 15, 35, 20],
        yLabels: ['₹50K', '₹37.5K', '₹25K', '₹12.5K', '₹0'],
        maxVal: 50,
        formatPoint: (val) => `₹${val}K`,
        color: '#10B981',
        gradientId: 'perfRevenueWeeklyGradient',
      },
      conversion: {
        title: 'Daily Win Rate (Current Week)',
        unit: '%',
        currentValue: '82.5%',
        subCycle: 'for week of Oct 13 - Oct 19, 2026',
        growth: '+9.1% vs last week',
        points: [72, 75, 85, 78, 88, 82.5],
        yLabels: ['100%', '75%', '50%', '25%', '0%'],
        maxVal: 100,
        formatPoint: (val) => `${val}%`,
        color: '#3B82F6',
        gradientId: 'perfConversionWeeklyGradient',
      },
    },
  };

  const currentDataset = dataConfig[timeRange][metricMode];

  // SVG coordinate calculations for 500x150 area
  const width = 500;
  const height = 150;
  const paddingLeft = 45;
  const paddingRight = 35;
  const paddingTop = 20;
  const paddingBottom = 25;

  const chartW = width - paddingLeft - paddingRight;
  const chartH = height - paddingTop - paddingBottom;

  const coords = currentDataset.points.map((val, idx) => {
    const x = paddingLeft + (idx / (xLabels.length - 1)) * chartW;
    const y = paddingTop + chartH - (val / currentDataset.maxVal) * chartH;
    return { x, y, val };
  });

  // Construct SVG cubic curve
  const pathD = coords.reduce((acc, pt, idx, arr) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[idx - 1];
    const cp1x = prev.x + (pt.x - prev.x) / 2;
    const cp1y = prev.y;
    const cp2x = prev.x + (pt.x - prev.x) / 2;
    const cp2y = pt.y;
    return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${coords[coords.length - 1].x} ${paddingTop + chartH} L ${coords[0].x} ${paddingTop + chartH} Z`;

  return (
    <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-5 sm:p-6 shadow-2xs mb-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 mb-4 border-b border-[#EBEDF5] dark:border-[#23284B]">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">
                  Employee Performance Analytics
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EFFBF5] dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-[#DCF6E8] dark:border-emerald-800/40">
                  <Sparkles className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                  Top Tier
                </span>
              </div>
              <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                {timeRange === 'weekly' ? 'Weekly sprint pace' : 'Monthly milestones'}, closure velocity, and pipeline growth for {staffName}
              </p>
            </div>
          </div>
        </div>

        {/* View Switchers: Weekly/Monthly + Metric */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Time Range Toggle: Weekly vs Monthly */}
          <div className="flex p-1 rounded-xl bg-[#F1F3F9] dark:bg-[#171B36] border border-[#EBEDF5] dark:border-[#23284B] text-xs">
            <button
              onClick={() => setTimeRange('weekly')}
              className={clsx(
                'px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5',
                timeRange === 'weekly'
                  ? 'bg-white dark:bg-[#12152B] text-[#743CF5] dark:text-[#C49BFF] shadow-xs'
                  : 'text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8]'
              )}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Weekly</span>
            </button>
            <button
              onClick={() => setTimeRange('monthly')}
              className={clsx(
                'px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5',
                timeRange === 'monthly'
                  ? 'bg-white dark:bg-[#12152B] text-[#743CF5] dark:text-[#C49BFF] shadow-xs'
                  : 'text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8]'
              )}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Monthly</span>
            </button>
          </div>

          {/* Metric Selector */}
          <div className="flex p-1 rounded-xl bg-[#F8F9FD] dark:bg-[#171B36] border border-[#EBEDF5] dark:border-[#23284B] text-xs">
            <button
              onClick={() => setMetricMode('deals')}
              className={clsx(
                'px-3 py-1.5 rounded-lg font-semibold transition-all',
                metricMode === 'deals'
                  ? 'bg-white dark:bg-[#12152B] text-[#743CF5] dark:text-[#C49BFF] shadow-xs'
                  : 'text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8]'
              )}
            >
              Deals Closed
            </button>
            <button
              onClick={() => setMetricMode('revenue')}
              className={clsx(
                'px-3 py-1.5 rounded-lg font-semibold transition-all',
                metricMode === 'revenue'
                  ? 'bg-white dark:bg-[#12152B] text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8]'
              )}
            >
              Revenue
            </button>
            <button
              onClick={() => setMetricMode('conversion')}
              className={clsx(
                'px-3 py-1.5 rounded-lg font-semibold transition-all',
                metricMode === 'conversion'
                  ? 'bg-white dark:bg-[#12152B] text-[#3B82F6] dark:text-blue-400 shadow-xs'
                  : 'text-[#73788D] dark:text-[#9DA3BF] hover:text-[#17182D] dark:hover:text-[#F3F4F8]'
              )}
            >
              Win Rate
            </button>
          </div>

          <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-[#EFFBF5] dark:bg-emerald-950/40 border border-[#DCF6E8] dark:border-emerald-800/40 px-2.5 py-1.5 rounded-xl">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>{currentDataset.growth}</span>
          </div>
        </div>
      </div>

      {/* Main Chart + Quick KPI Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
        {/* SVG Graph (3 Cols on Desktop) */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-extrabold text-[#17182D] dark:text-[#F3F4F8]">
                {currentDataset.currentValue}
              </span>
              <span className="text-xs font-medium text-[#73788D] dark:text-[#9DA3BF]">
                {currentDataset.subCycle}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF] hidden sm:inline">
              Mode: {timeRange === 'weekly' ? 'Weekly' : 'Monthly'} ({currentDataset.title})
            </span>
          </div>

          <div className="relative w-full h-52 sm:h-56">
            <svg
              className="w-full h-full overflow-visible"
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id={currentDataset.gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={currentDataset.color} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={currentDataset.color} stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines & Y Axis Labels */}
              {currentDataset.yLabels.map((lbl, idx) => {
                const y = paddingTop + (idx / (currentDataset.yLabels.length - 1)) * chartH;
                return (
                  <g key={idx}>
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={width - paddingRight}
                      y2={y}
                      stroke="#F1F3F9"
                      className="dark:stroke-[#1E2347]"
                      strokeWidth="1"
                    />
                    <text
                      x={paddingLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="text-[10px] fill-[#73788D] dark:fill-[#9DA3BF] font-sans"
                    >
                      {lbl}
                    </text>
                  </g>
                );
              })}

              {/* Gradient Area */}
              <path d={areaD} fill={`url(#${currentDataset.gradientId})`} />

              {/* Main Line */}
              <path
                d={pathD}
                fill="none"
                stroke={currentDataset.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Data points */}
              {coords.map((pt, idx) => {
                const isLast = idx === coords.length - 1;
                return (
                  <g key={idx} className="group cursor-pointer">
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isLast ? 5 : 4}
                      fill={isLast ? currentDataset.color : '#ffffff'}
                      stroke={currentDataset.color}
                      strokeWidth={isLast ? 2.5 : 2}
                      className="transition-all hover:r-6"
                    />
                    {/* Tooltip on last or hover */}
                    {isLast && (
                      <g>
                        <rect
                          x={pt.x - 30}
                          y={pt.y - 24}
                          width="60"
                          height="18"
                          rx="4"
                          fill="#17182D"
                          className="dark:fill-[#272E54]"
                        />
                        <text
                          x={pt.x}
                          y={pt.y - 12}
                          textAnchor="middle"
                          fill="#ffffff"
                          className="text-[9px] font-bold font-sans"
                        >
                          {currentDataset.formatPoint(pt.val)}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* X Axis Labels */}
              {coords.map((pt, idx) => {
                const isLast = idx === coords.length - 1;
                return (
                  <text
                    key={idx}
                    x={pt.x}
                    y={height - 4}
                    textAnchor="middle"
                    className={clsx(
                      'text-[11px] font-sans',
                      isLast ? 'fill-[#17182D] dark:fill-[#F3F4F8] font-bold' : 'fill-[#73788D] dark:fill-[#9DA3BF]'
                    )}
                  >
                    {xLabels[idx]}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Performance KPI Cards (1 Col on Desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
          <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
            <div className="flex items-center gap-2 mb-1">
              <Target className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#C49BFF]" />
              <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF]">
                {timeRange === 'weekly' ? 'Weekly Sprint Goal' : 'Monthly Target'}
              </span>
            </div>
            <div className="text-lg font-extrabold text-[#17182D] dark:text-[#F3F4F8]">
              {timeRange === 'weekly' ? '96.5%' : '94.2%'}
            </div>
            <div className="w-full bg-[#E5E7EB] dark:bg-[#23284B] h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-[#743CF5] h-full rounded-full"
                style={{ width: timeRange === 'weekly' ? '96.5%' : '94.2%' }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF]">
                {timeRange === 'weekly' ? 'Daily Pace' : 'Closure Velocity'}
              </span>
            </div>
            <div className="text-lg font-extrabold text-[#17182D] dark:text-[#F3F4F8]">
              {timeRange === 'weekly' ? '1.2 Deals/day' : '11.4 Days'}
            </div>
            <p className="text-[10px] text-emerald-800 dark:text-emerald-400 font-medium mt-0.5">
              {timeRange === 'weekly' ? 'On track for weekly quota' : '3.2 days faster than avg'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
            <div className="flex items-center gap-2 mb-1">
              <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF]">Client Satisfaction</span>
            </div>
            <div className="text-lg font-extrabold text-[#17182D] dark:text-[#F3F4F8]">4.9 / 5.0 ⭐</div>
            <p className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
              {timeRange === 'weekly' ? '100% positive feedback' : 'Based on 18 verified reviews'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3B82F6] dark:text-blue-400" />
              <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF]">Meeting Conversion</span>
            </div>
            <div className="text-lg font-extrabold text-[#17182D] dark:text-[#F3F4F8]">
              {timeRange === 'weekly' ? '75.0%' : '68.5%'}
            </div>
            <p className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
              {scheduledMeetings} scheduled meetings active
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
