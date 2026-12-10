"use client";

import React, { useState, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/ui/StatCard';
import { GrowthOverviewBarChart } from '@/components/charts/GrowthOverviewBarChart';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';
import { INITIAL_REPORTS } from '@/lib/demo-data';
import { useCrm } from '@/context/CrmContext';
import { financeSummary } from '@/lib/finance';
import {
  Users,
  Target,
  Building2,
  IndianRupee,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
} from 'lucide-react';

export default function ReportsPage() {
  const { leads, clients, payments, showBackendNotice } = useCrm();
  const { filter: dateFilter, setFilter: setDateFilter, matchesDate, periodLabel } = useDateRangeFilter('all');
  const [reports] = useState(INITIAL_REPORTS);

  const filteredLeads = useMemo(() => leads.filter((l) => matchesDate(l.date)), [leads, dateFilter]);
  const filteredClients = useMemo(() => clients.filter((c) => matchesDate(c.joinedDate)), [clients, dateFilter]);
  const filteredPayments = useMemo(() => payments.filter((p) => matchesDate(p.date)), [payments, dateFilter]);
  // Shared finance rules: received = advance + PAID payments
  const totalRevenue = financeSummary(filteredClients, filteredPayments).received;
  const conversions = filteredLeads.filter((l) => l.status === 'Success').length;

  return (
    <AppShell title="Reports & Analytics">
      {/* Top Header Row with Date Filter & Export */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">Reports &amp; Analytics</h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            {periodLabel} · Key enterprise business metrics and downloadable audits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <DateRangeFilter value={dateFilter} onChange={setDateFilter} />

          <button
            onClick={() => showBackendNotice('Bulk Export All Reports')}
            className="p-2 rounded-xl border border-crm-border dark:border-[#23284B] bg-white dark:bg-[#12152B] text-crm-slate dark:text-[#9DA3BF] hover:text-crm-navy dark:hover:text-[#F3F4F8] hover:bg-slate-50 dark:hover:bg-[#171B36] shadow-xs"
            title="Export"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard
          label="Total Leads"
          value={filteredLeads.length}
          change="12%"
          isPositive={true}
          icon={Users}
          iconBgColor="bg-[#F5F0FF] dark:bg-[#171B36]"
          iconColor="text-[#743CF5] dark:text-[#B47EFF]"
          cardBgColor="bg-[#F5F0FF] dark:bg-[#12152B]"
          cardBorderColor="border-[#EDE5FF] dark:border-[#23284B]"
        />
        <StatCard
          label="Conversions"
          value={conversions}
          change="8%"
          isPositive={true}
          icon={Target}
          iconBgColor="bg-emerald-50 dark:bg-[#171B36]"
          iconColor="text-emerald-700 dark:text-emerald-400"
          cardBgColor="bg-white dark:bg-[#12152B]"
          cardBorderColor="border-crm-border dark:border-[#23284B]"
        />
        <StatCard
          label="Clients"
          value={filteredClients.length}
          change="18%"
          isPositive={true}
          icon={Building2}
          iconBgColor="bg-[#EFFBF5] dark:bg-[#171B36]"
          iconColor="text-[#10B981] dark:text-emerald-400"
          cardBgColor="bg-[#EFFBF5] dark:bg-[#12152B]"
          cardBorderColor="border-[#DCF6E8] dark:border-[#23284B]"
        />
        <StatCard
          label="Revenue Received"
          value={`₹${totalRevenue.toLocaleString('en-IN')}`}
          change="22%"
          isPositive={true}
          icon={IndianRupee}
          iconBgColor="bg-emerald-50 dark:bg-[#171B36]"
          iconColor="text-emerald-700 dark:text-emerald-400"
          cardBgColor="bg-white dark:bg-[#12152B]"
          cardBorderColor="border-crm-border dark:border-[#23284B]"
        />
      </div>

      {/* Recent Reports Table Card */}
      <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-4 sm:p-5 shadow-crm mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm sm:text-base font-bold text-crm-navy dark:text-[#F3F4F8]">Recent Reports</h3>
          <button
            onClick={() => showBackendNotice('Reports Archive')}
            className="text-xs font-semibold text-crm-primary dark:text-[#B47EFF] hover:underline"
          >
            View All
          </button>
        </div>

        {/* Mobile Reports List View */}
        <div className="block sm:hidden divide-y divide-[#EBEDF5] dark:divide-[#23284B]">
          {reports.map((report) => (
            <div key={report.id} className="py-3.5 space-y-2 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {report.format === 'PDF' ? (
                    <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                  ) : (
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  <span className="font-semibold text-xs text-crm-navy dark:text-[#F3F4F8] truncate">{report.name}</span>
                </div>
                <button
                  onClick={() => showBackendNotice(`Download ${report.name} (${report.format})`)}
                  className="p-1.5 rounded-lg border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] text-[#743CF5] dark:text-[#B47EFF] hover:bg-[#F5F0FF] dark:hover:bg-[#23284B] active:scale-95 transition-all shrink-0"
                  title="Download file"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#73788D] dark:text-[#9DA3BF] pt-1">
                <span>{report.date} • {report.count} records</span>
                <StatusBadge status={report.format} />
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Reports Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-crm-border dark:border-[#23284B] bg-slate-50/50 dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF] font-medium">
                <th className="px-4 py-3 font-semibold uppercase tracking-wider">Report Name</th>
                <th className="px-4 py-3 font-semibold uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 font-semibold uppercase tracking-wider">Count</th>
                <th className="px-4 py-3 font-semibold uppercase tracking-wider">Format</th>
                <th className="px-4 py-3 font-semibold uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-crm-border/60 dark:divide-[#23284B]">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-slate-50/80 dark:hover:bg-[#171B36]/50 transition-colors">
                  <td className="px-4 py-3.5 font-semibold text-crm-navy dark:text-[#F3F4F8]">
                    <div className="flex items-center gap-2">
                      {report.format === 'PDF' ? (
                        <FileText className="w-4 h-4 text-rose-500" />
                      ) : (
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span>{report.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-crm-slate dark:text-[#9DA3BF]">{report.date}</td>
                  <td className="px-4 py-3.5 font-medium text-crm-navy dark:text-[#F3F4F8]">{report.count}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={report.format} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      onClick={() => showBackendNotice(`Download ${report.name} (${report.format})`)}
                      className="p-1.5 rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:text-crm-primary dark:hover:text-[#B47EFF] hover:bg-blue-50 dark:hover:bg-[#171B36] transition-colors"
                      title="Download file"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Growth Overview Bar Chart */}
      <div>
        <GrowthOverviewBarChart />
      </div>
    </AppShell>
  );
}
