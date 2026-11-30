"use client";

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/ui/StatCard';
import { LeadStatusOverview } from '@/components/charts/LeadStatusOverview';
import { SourceAnalysisDonut } from '@/components/charts/SourceAnalysisDonut';
import { LeadGrowthChart } from '@/components/charts/LeadGrowthChart';
import { GrowthOverviewBarChart } from '@/components/charts/GrowthOverviewBarChart';
import {
  Users,
  Building2,
  IndianRupee,
  Clock,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { useCrm } from '@/context/CrmContext';

export default function DashboardPage() {
  const { leads, clients } = useCrm();

  const totalLeads = leads.length >= 10 ? 248 : leads.length;
  const activeClients = clients.filter((c) => c.status === 'Active').length >= 8 ? 120 : clients.length;
  const totalReceived = 125000;
  const totalRevenue = 350000;
  const pendingPayment = 175000;

  return (
    <AppShell title="Dashboard">
      {/* Top Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
            Overview - This Month
          </p>
        </div>

        {/* Date Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-white dark:bg-[#12152B] text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8] shadow-2xs self-start sm:self-auto">
          <Calendar className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#B47EFF]" />
          <span>Mon, 20 Oct 2026</span>
        </div>
      </div>

      {/* Summary Stat Cards Grid: Total Counts */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-5 mb-6 sm:mb-8">
        <StatCard
          label="Total Leads"
          value={totalLeads}
          change="12%"
          isPositive={true}
          icon={Users}
          cardBgColor="bg-[#F5F0FF] dark:bg-[#12152B]"
          cardBorderColor="border-[#EDE5FF] dark:border-[#23284B]"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#743CF5] dark:text-[#B47EFF]"
          href="/leads"
        />
        <StatCard
          label="Active Clients"
          value={activeClients}
          change="8%"
          isPositive={true}
          icon={Building2}
          cardBgColor="bg-[#EFFBF5] dark:bg-[#12152B]"
          cardBorderColor="border-[#DCF6E8] dark:border-[#23284B]"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#10B981] dark:text-emerald-400"
          href="/clients"
        />
        <StatCard
          label="Total Revenue"
          value={`₹${totalRevenue.toLocaleString('en-IN')}`}
          change="18%"
          isPositive={true}
          icon={IndianRupee}
          cardBgColor="bg-[#FFF7ED] dark:bg-[#12152B]"
          cardBorderColor="border-[#FFE8CC] dark:border-[#23284B]"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#F97316] dark:text-orange-400"
          href="/payments"
        />
        <StatCard
          label="Total Received"
          value={`₹${totalReceived.toLocaleString('en-IN')}`}
          change="22%"
          isPositive={true}
          icon={CheckCircle2}
          cardBgColor="bg-[#EFFBF9] dark:bg-[#12152B]"
          cardBorderColor="border-[#D0F4EE] dark:border-[#23284B]"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#14B8A6] dark:text-teal-400"
          href="/payments"
        />
        <StatCard
          label="Pending Payment"
          value={`₹${pendingPayment.toLocaleString('en-IN')}`}
          change="12%"
          isPositive={false}
          icon={Clock}
          cardBgColor="bg-[#EFF6FF] dark:bg-[#12152B]"
          cardBorderColor="border-[#DBEAFE] dark:border-[#23284B]"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#3B82F6] dark:text-blue-400"
          className="col-span-2 sm:col-span-1"
          href="/payments"
        />
      </div>

      {/* Analytics Visuals Grid: Lead Status Overview + Source Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6 sm:mb-8">
        <div className="lg:col-span-7">
          <LeadStatusOverview />
        </div>
        <div className="lg:col-span-5">
          <SourceAnalysisDonut />
        </div>
      </div>

      {/* Trend & Growth Visuals: Lead Growth Trend + Monthly Revenue Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <LeadGrowthChart />
        </div>
        <div className="lg:col-span-5">
          <GrowthOverviewBarChart />
        </div>
      </div>
    </AppShell>
  );
}
