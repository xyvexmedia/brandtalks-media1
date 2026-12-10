"use client";

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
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
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  UserPlus,
  ClipboardCheck,
  FileText,
} from 'lucide-react';
import { useCrm } from '@/context/CrmContext';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';

export default function DashboardPage() {
  const { leads, clients, payments } = useCrm();
  const { filter, setFilter, matchesDate, periodLabel } = useDateRangeFilter('all');

  const filteredLeads = useMemo(
    () => leads.filter((l) => matchesDate(l.date)),
    [leads, filter]
  );

  const filteredClients = useMemo(
    () => clients.filter((c) => matchesDate(c.joinedDate)),
    [clients, filter]
  );

  const filteredPayments = useMemo(
    () => payments.filter((p) => matchesDate(p.date)),
    [payments, filter]
  );

  const totalLeads = filteredLeads.length;
  const activeClients = filteredClients.filter((c) => c.status === 'Active').length;
  const totalRevenue = filteredPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalReceived = filteredPayments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const pendingPayment = filteredPayments
    .filter((p) => p.status !== 'Paid')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <AppShell title="Dashboard">
      {/* ========================================================= */}
      {/* MOBILE VIEW (< lg): Dark Obsidian Neon CRM Dashboard       */}
      {/* ========================================================= */}
      <div className="lg:hidden -m-3.5 sm:-m-6 -mb-24 sm:-mb-20 p-4 sm:p-6 pb-28 sm:pb-24 min-h-[calc(100dvh-4rem)] bg-[#F8F9FD] dark:bg-[#080A0F] text-[#17182D] dark:text-white transition-colors duration-200">
        {/* Mobile Header */}
        <div className="mb-4">
          <h1 className="text-[26px] font-bold text-[#17182D] dark:text-white tracking-tight leading-tight">
            CRM Dashboard
          </h1>
          <p className="text-[13px] text-[#73788D] dark:text-[#8E95A5] mt-0.5">
            {periodLabel}
          </p>
        </div>

        {/* Mobile Date Filter Bar */}
        <DateRangeFilter value={filter} onChange={setFilter} className="mb-5" />

        {/* Mobile KPI Cards Grid: 2x2 + 1 Full-Width */}
        <div className="grid grid-cols-2 gap-3.5 mb-6">
          {/* 1. Total Leads (Vibrant Lime) */}
          <Link
            href="/leads"
            className="relative overflow-hidden rounded-[20px] p-4 bg-gradient-to-br from-[#DCFF42] via-[#A9EB24] to-[#7ACC12] shadow-[0_8px_28px_rgba(169,235,36,0.22)] active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[168px]"
          >
            <svg
              className="pointer-events-none absolute -bottom-3 -right-3 w-28 h-20 opacity-35"
              viewBox="0 0 120 80"
              fill="none"
            >
              <path
                d="M0 72 C28 72, 36 26, 68 30 C92 33, 98 10, 120 12 L120 80 L0 80 Z"
                fill="url(#limeWave)"
              />
              <defs>
                <linearGradient id="limeWave" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.1" />
                </linearGradient>
              </defs>
            </svg>

            <div className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-[#111827]" />
            </div>

            <div className="mt-3 relative z-10">
              <p className="text-[11px] font-extrabold tracking-wider uppercase text-[#0B0D12]/80">
                TOTAL LEADS
              </p>
              <p className="text-[30px] font-extrabold text-[#0B0D12] leading-none mt-1 tracking-tight">
                {totalLeads}
              </p>
              <div className="mt-2.5">
                <span className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-black/15 text-[#0B0D12] text-[11px] font-bold">
                  <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />
                  12%
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#0B0D12]/75 mt-1.5">
                vs last month
              </p>
            </div>
          </Link>

          {/* 2. Active Clients (Deep Purple Glow) */}
          <Link
            href="/clients"
            className="relative overflow-hidden rounded-[20px] p-4 bg-gradient-to-br from-[#3B126E] via-[#210B40] to-[#110822] border border-purple-500/40 shadow-[0_8px_28px_rgba(147,51,234,0.18)] active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[168px]"
          >
            <svg
              className="pointer-events-none absolute -bottom-3 -right-3 w-28 h-20 opacity-45"
              viewBox="0 0 120 80"
              fill="none"
            >
              <path
                d="M10 78 C36 74, 48 36, 76 42 C96 46, 102 22, 120 20"
                stroke="#A855F7"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M10 78 C36 74, 48 36, 76 42 C96 46, 102 22, 120 20 L120 80 L10 80 Z"
                fill="url(#purpleWave)"
              />
              <defs>
                <linearGradient id="purpleWave" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#A855F7" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>

            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/25 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-[#D8B4FE]" />
            </div>

            <div className="mt-3 relative z-10">
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#C084FC]">
                ACTIVE CLIENTS
              </p>
              <p className="text-[30px] font-extrabold text-white leading-none mt-1 tracking-tight">
                {activeClients}
              </p>
              <div className="mt-2.5">
                <span className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-purple-500/25 text-[#E9D5FF] text-[11px] font-bold">
                  <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />
                  8%
                </span>
              </div>
              <p className="text-[11px] text-white/65 mt-1.5">
                vs last month
              </p>
            </div>
          </Link>

          {/* 3. Total Revenue (Deep Emerald Glow) */}
          <Link
            href="/payments"
            className="relative overflow-hidden rounded-[20px] p-4 bg-gradient-to-br from-[#064E2E] via-[#042A1A] to-[#06140E] border border-emerald-500/35 shadow-[0_8px_28px_rgba(16,185,129,0.16)] active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[168px]"
          >
            <svg
              className="pointer-events-none absolute -bottom-3 -right-3 w-28 h-20 opacity-45"
              viewBox="0 0 120 80"
              fill="none"
            >
              <path
                d="M10 78 C38 72, 52 38, 78 44 C98 48, 104 20, 120 18"
                stroke="#22C55E"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M10 78 C38 72, 52 38, 78 44 C98 48, 104 20, 120 18 L120 80 L10 80 Z"
                fill="url(#emeraldWave)"
              />
              <defs>
                <linearGradient id="emeraldWave" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22C55E" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#22C55E" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>

            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/25 flex items-center justify-center">
              <IndianRupee className="w-5 h-5 text-[#4ADE80]" />
            </div>

            <div className="mt-3 relative z-10">
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#4ADE80]">
                TOTAL REVENUE
              </p>
              <p className="text-[24px] sm:text-[26px] font-extrabold text-white leading-none mt-1.5 tracking-tight whitespace-nowrap">
                ₹{totalRevenue.toLocaleString('en-IN')}
              </p>
              <div className="mt-2.5">
                <span className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-emerald-500/25 text-[#86EFAC] text-[11px] font-bold">
                  <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />
                  18%
                </span>
              </div>
              <p className="text-[11px] text-white/65 mt-1.5">
                vs last month
              </p>
            </div>
          </Link>

          {/* 4. Total Received (Deep Teal Glow) */}
          <Link
            href="/payments"
            className="relative overflow-hidden rounded-[20px] p-4 bg-gradient-to-br from-[#0D4A4B] via-[#072B2E] to-[#061518] border border-teal-400/35 shadow-[0_8px_28px_rgba(45,212,191,0.16)] active:scale-[0.98] transition-transform flex flex-col justify-between min-h-[168px]"
          >
            <svg
              className="pointer-events-none absolute -bottom-3 -right-3 w-28 h-20 opacity-45"
              viewBox="0 0 120 80"
              fill="none"
            >
              <path
                d="M10 78 C38 72, 52 38, 78 44 C98 48, 104 20, 120 18"
                stroke="#2DD4BF"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M10 78 C38 72, 52 38, 78 44 C98 48, 104 20, 120 18 L120 80 L10 80 Z"
                fill="url(#tealWave)"
              />
              <defs>
                <linearGradient id="tealWave" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>

            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/25 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#2DD4BF]" />
            </div>

            <div className="mt-3 relative z-10">
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#2DD4BF]">
                TOTAL RECEIVED
              </p>
              <p className="text-[24px] sm:text-[26px] font-extrabold text-white leading-none mt-1.5 tracking-tight whitespace-nowrap">
                ₹{totalReceived.toLocaleString('en-IN')}
              </p>
              <div className="mt-2.5">
                <span className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-teal-500/25 text-[#99F6E4] text-[11px] font-bold">
                  <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />
                  22%
                </span>
              </div>
              <p className="text-[11px] text-white/65 mt-1.5">
                vs last month
              </p>
            </div>
          </Link>

          {/* 5. Pending Payments (Full-Width Amber/Gold Glow) */}
          <Link
            href="/payments"
            className="col-span-2 relative overflow-hidden rounded-[20px] p-4 bg-gradient-to-br from-[#3D2607] via-[#211506] to-[#110C06] border border-amber-500/40 shadow-[0_8px_28px_rgba(245,158,11,0.16)] active:scale-[0.99] transition-transform flex items-center justify-between gap-4"
          >
            <svg
              className="pointer-events-none absolute -bottom-3 right-8 w-44 h-20 opacity-45"
              viewBox="0 0 180 80"
              fill="none"
            >
              <path
                d="M0 76 C45 72, 62 34, 98 40 C128 45, 145 18, 180 24"
                stroke="#FBBF24"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M0 76 C45 72, 62 34, 98 40 C128 45, 145 18, 180 24 L180 80 L0 80 Z"
                fill="url(#amberWave)"
              />
              <defs>
                <linearGradient id="amberWave" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>

            <div className="relative z-10 min-w-0">
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#FBBF24]">
                PENDING PAYMENTS
              </p>
              <p className="text-[28px] font-extrabold text-white leading-none mt-1.5 tracking-tight whitespace-nowrap">
                ₹{pendingPayment.toLocaleString('en-IN')}
              </p>
              <div className="flex items-center gap-2 mt-3">
                <span className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-rose-500/25 text-rose-300 text-[11px] font-bold">
                  <ArrowDownRight className="w-3 h-3 stroke-[2.5]" />
                  12%
                </span>
                <span className="text-[11px] text-white/65">vs last month</span>
              </div>
            </div>

            <div className="relative z-10 w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center shrink-0">
              <Clock className="w-7 h-7 text-[#FBBF24]" />
            </div>
          </Link>
        </div>

        {/* Quick Actions Section */}
        <div className="mb-6">
          <h2 className="text-[18px] font-bold text-[#17182D] dark:text-white tracking-tight mb-3">
            Quick Actions
          </h2>
          <div className="grid grid-cols-4 gap-2.5">
            <Link
              href="/leads"
              className="flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-white dark:bg-[#12151C] border border-[#EBEDF5] dark:border-white/[0.08] hover:border-[#743CF5]/40 dark:hover:border-white/20 shadow-2xs active:scale-95 transition-all text-center min-h-[88px]"
            >
              <UserPlus className="w-6 h-6 text-[#65A30D] dark:text-[#B8F527] stroke-[1.8]" />
              <span className="text-[11px] font-medium text-[#17182D] dark:text-white/90 leading-tight">
                Add Lead
              </span>
            </Link>

            <Link
              href="/clients"
              className="flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-white dark:bg-[#12151C] border border-[#EBEDF5] dark:border-white/[0.08] hover:border-[#743CF5]/40 dark:hover:border-white/20 shadow-2xs active:scale-95 transition-all text-center min-h-[88px]"
            >
              <Building2 className="w-6 h-6 text-[#743CF5] dark:text-[#C084FC] stroke-[1.8]" />
              <span className="text-[11px] font-medium text-[#17182D] dark:text-white/90 leading-tight">
                Add Client
              </span>
            </Link>

            <Link
              href="/tasks"
              className="flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-white dark:bg-[#12151C] border border-[#EBEDF5] dark:border-white/[0.08] hover:border-[#743CF5]/40 dark:hover:border-white/20 shadow-2xs active:scale-95 transition-all text-center min-h-[88px]"
            >
              <ClipboardCheck className="w-6 h-6 text-[#0284C7] dark:text-[#38BDF8] stroke-[1.8]" />
              <span className="text-[11px] font-medium text-[#17182D] dark:text-white/90 leading-tight">
                Add Task
              </span>
            </Link>

            <Link
              href="/payments"
              className="flex flex-col items-center justify-center gap-2 py-3.5 px-1.5 rounded-2xl bg-white dark:bg-[#12151C] border border-[#EBEDF5] dark:border-white/[0.08] hover:border-[#743CF5]/40 dark:hover:border-white/20 shadow-2xs active:scale-95 transition-all text-center min-h-[88px]"
            >
              <FileText className="w-6 h-6 text-[#D97706] dark:text-[#FACC15] stroke-[1.8]" />
              <span className="text-[11px] font-medium text-[#17182D] dark:text-white/90 leading-tight">
                Create Invoice
              </span>
            </Link>
          </div>
        </div>

        {/* Analytics Visuals below the fold on mobile */}
        <div className="space-y-5">
          <LeadStatusOverview leadsList={filteredLeads} />
          <SourceAnalysisDonut leadsList={filteredLeads} />
          <LeadGrowthChart />
          <GrowthOverviewBarChart />
        </div>
      </div>

      {/* ========================================================= */}
      {/* DESKTOP VIEW (lg+): Original Dashboard Layout             */}
      {/* ========================================================= */}
      <div className="hidden lg:block">
        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">
              Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
              Overview - {periodLabel}
            </p>
          </div>

          {/* Date Filter Bar (Desktop) */}
          <DateRangeFilter value={filter} onChange={setFilter} />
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
            <LeadStatusOverview leadsList={filteredLeads} />
          </div>
          <div className="lg:col-span-5">
            <SourceAnalysisDonut leadsList={filteredLeads} />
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
      </div>
    </AppShell>
  );
}
