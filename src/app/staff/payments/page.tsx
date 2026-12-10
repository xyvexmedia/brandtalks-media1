"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/ui/StatCard';
import { SearchInput } from '@/components/ui/SearchInput';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';
import { FilterTabs } from '@/components/ui/FilterControls';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PaymentStatusDropdown } from '@/components/payments/PaymentStatusDropdown';
import { Payment, PaymentStatus } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import {
  IndianRupee,
  Receipt,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Send,
  Building,
  Briefcase,
} from 'lucide-react';
import { clsx } from 'clsx';
import { OverdueBadge } from '@/components/ui/OverdueBadge';
import { financeSummary, formatDueDate, isOverdue, paymentsForClient } from '@/lib/finance';

function StaffPaymentsContent() {
  const { currentUser, payments, clients, updatePayment, showBackendNotice } = useCrm();

  const searchParams = useSearchParams();
  const initialStatus = searchParams?.get('status') || 'ALL';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatusTab, setActiveStatusTab] = useState(initialStatus);

  useEffect(() => {
    const statusParam = searchParams?.get('status');
    if (statusParam) {
      setActiveStatusTab(statusParam);
    }
  }, [searchParams]);

  const staffId = currentUser.id || 'staff-2';

  // Filter clients and payments assigned to this staff member
  const myAssignedClients = useMemo(() => {
    return clients.filter((c) => c.assignedStaffId === staffId);
  }, [clients, staffId]);

  // Invoices for this staff member: assigned to them, or raised for any of their clients
  const myAssignedPayments = useMemo(() => {
    const clientPaymentIds = new Set(
      myAssignedClients.flatMap((c) => paymentsForClient(c, payments).map((p) => p.id))
    );
    return payments.filter((p) => p.assignedStaffId === staffId || clientPaymentIds.has(p.id));
  }, [payments, myAssignedClients, staffId]);

  // Shared finance rules: received = advance + PAID payments, balance = max(0, total - received)
  const summary = useMemo(
    () => financeSummary(myAssignedClients, myAssignedPayments),
    [myAssignedClients, myAssignedPayments]
  );
  const totalProjectValue = summary.total;
  const totalReceived = summary.received;
  const pendingAmount = summary.balance;

  const tabCounts = useMemo(() => {
    return {
      ALL: myAssignedPayments.length,
      Pending: myAssignedPayments.filter((p) => p.status === 'Pending').length,
      Overdue: myAssignedPayments.filter((p) => p.status === 'Overdue').length,
      Paid: myAssignedPayments.filter((p) => p.status === 'Paid').length,
    };
  }, [myAssignedPayments]);

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate } = useDateRangeFilter('all');

  const filteredPayments = useMemo(() => {
    return myAssignedPayments.filter((p) => {
      const matchesSearch =
        p.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.serviceCategory.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTab =
        activeStatusTab === 'ALL' || p.status === activeStatusTab;

      return matchesSearch && matchesTab && matchesDate(p.date);
    });
  }, [myAssignedPayments, searchQuery, activeStatusTab, dateFilter]);

  return (
    <AppShell title="Payments" isStaffMode={true}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#17182D] dark:text-[#F3F4F8] tracking-tight">
            Payments
          </h2>
          <p className="text-xs sm:text-sm text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
            Billing status and payment tracking for your assigned accounts
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-white dark:bg-[#12152B] text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8] shadow-2xs self-start sm:self-auto">
          <Calendar className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#B47EFF]" />
          <span>{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
      </div>

      {/* KPI Cards: Total Project Value, Total Received, and Pending Amount */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
        <StatCard
          label="Total Project Value"
          value={`₹${totalProjectValue.toLocaleString('en-IN')}`}
          subtext="Assigned client project contracts"
          icon={Briefcase}
          cardBgColor="bg-[#F5F0FF] dark:bg-[#743CF5]/15"
          cardBorderColor="border-[#EDE5FF] dark:border-[#743CF5]/30"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#743CF5] dark:text-[#C49BFF]"
        />
        <StatCard
          label="Total Received"
          value={`₹${totalReceived.toLocaleString('en-IN')}`}
          subtext="Cleared advances & collections"
          icon={CheckCircle2}
          cardBgColor="bg-[#EFFBF5] dark:bg-emerald-950/30"
          cardBorderColor="border-[#DCF6E8] dark:border-emerald-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Pending Amount"
          value={`₹${pendingAmount.toLocaleString('en-IN')}`}
          subtext="Balance awaiting settlement"
          icon={Clock}
          cardBgColor="bg-[#FFF1F2] dark:bg-rose-950/30"
          cardBorderColor="border-[#FFE4E6] dark:border-rose-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-rose-600 dark:text-rose-400"
        />
      </div>

      {/* Status Filter Tabs */}
      <div className="mb-6">
        <FilterTabs
          variant="cards"
          activeKey={activeStatusTab}
          onChange={setActiveStatusTab}
          options={[
            {
              key: 'ALL',
              label: 'All Invoices',
              count: tabCounts.ALL,
              icon: <Receipt className="w-4 h-4 text-[#743CF5] dark:text-[#B47EFF]" />,
            },
            {
              key: 'Pending',
              label: 'Pending',
              count: tabCounts.Pending,
              icon: <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
            },
            {
              key: 'Overdue',
              label: 'Overdue',
              count: tabCounts.Overdue,
              icon: <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
            },
            {
              key: 'Paid',
              label: 'Paid',
              count: tabCounts.Paid,
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
            },
          ]}
        />
      </div>

      {/* Search Bar & Date Filter */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by invoice number, company, or service..."
          />
        </div>
        <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
      </div>

      {/* Mobile Card List (visible on mobile screens) */}
      <div className="block sm:hidden space-y-3 mb-6">
        {filteredPayments.map((p) => (
          <div
            key={p.id}
            className="p-4 bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] shadow-crm space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-xs text-[#17182D] dark:text-[#F3F4F8] flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-[#73788D] dark:text-[#9DA3BF]" />
                  <span>{p.invoiceNumber}</span>
                </div>
                <div className="text-xs text-[#17182D] dark:text-[#F3F4F8] font-medium flex items-center gap-1 mt-1">
                  <Building className="w-3.5 h-3.5 text-[#73788D] dark:text-[#9DA3BF]" />
                  <span>{p.company}</span>
                </div>
              </div>
              <PaymentStatusDropdown
                status={p.status}
                onChange={(newStatus) => updatePayment(p.id, { status: newStatus })}
                align="right"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#73788D] dark:text-[#9DA3BF] pt-2 border-t border-slate-100 dark:border-[#23284B]">
              <span>{p.serviceCategory}</span>
              <span
                className={clsx(
                  'font-medium',
                  p.status === 'Overdue' || isOverdue(p.dueDate, p.status === 'Paid') ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-[#73788D] dark:text-[#9DA3BF]'
                )}
              >
                Due: {formatDueDate(p.dueDate)} <OverdueBadge dueDate={p.dueDate} done={p.status === 'Paid'} />
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-[#23284B]">
              <span className="font-bold text-sm text-[#17182D] dark:text-[#F3F4F8]">
                ₹{p.amount.toLocaleString('en-IN')}
              </span>
              <div className="flex items-center gap-1.5">
                {p.status !== 'Paid' ? (
                  <>
                    <button
                      onClick={() => updatePayment(p.id, { status: 'Paid' })}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] border border-emerald-200 dark:border-emerald-800/40 transition-colors"
                    >
                      Mark Paid
                    </button>
                    <button
                      onClick={() => showBackendNotice(`Reminder for ${p.invoiceNumber}`)}
                      className="p-1 rounded-lg border border-[#EBEDF5] dark:border-[#23284B] hover:bg-slate-100 dark:hover:bg-[#171B36] text-[#73788D] dark:text-[#9DA3BF] transition-colors"
                      title="Send reminder"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}

        {filteredPayments.length === 0 && (
          <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-8 text-center text-xs text-[#73788D] dark:text-[#9DA3BF] italic">
            No invoices found matching your filter.
          </div>
        )}
      </div>

      {/* Desktop Table (hidden on mobile, visible on sm and above) */}
      <div className="hidden sm:block bg-white dark:bg-[#12152B] rounded-2xl border border-[#EBEDF5] dark:border-[#23284B] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] text-[#73788D] dark:text-[#9DA3BF] font-semibold">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Client / Company</th>
                <th className="py-3 px-4">Service Category</th>
                <th className="py-3 px-4">Invoice Date</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F9] dark:divide-[#23284B]">
              {filteredPayments.map((p) => (
                <tr key={p.id} className="hover:bg-[#F8F9FD] dark:hover:bg-[#171B36]/50 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-[#17182D] dark:text-[#F3F4F8]">
                    <div className="flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-[#73788D] dark:text-[#9DA3BF]" />
                      <span>{p.invoiceNumber}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#17182D] dark:text-[#F3F4F8]">
                    <div className="flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-[#73788D] dark:text-[#9DA3BF]" />
                      <span>{p.company}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-[#73788D] dark:text-[#9DA3BF]">{p.serviceCategory}</td>
                  <td className="py-3.5 px-4 text-[#73788D] dark:text-[#9DA3BF]">{p.date}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={clsx(
                        'font-medium',
                        p.status === 'Overdue' || isOverdue(p.dueDate, p.status === 'Paid') ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-[#73788D] dark:text-[#9DA3BF]'
                      )}
                    >
                      {formatDueDate(p.dueDate)}
                    </span>{' '}
                    <OverdueBadge dueDate={p.dueDate} done={p.status === 'Paid'} />
                  </td>
                  <td className="py-3.5 px-4">
                    <PaymentStatusDropdown
                      status={p.status}
                      onChange={(newStatus) => updatePayment(p.id, { status: newStatus })}
                    />
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-[#17182D] dark:text-[#F3F4F8]">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {p.status !== 'Paid' ? (
                        <>
                          <button
                            onClick={() => updatePayment(p.id, { status: 'Paid' })}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 font-semibold text-[11px] border border-emerald-200 dark:border-emerald-800/40 transition-colors"
                          >
                            Mark Paid
                          </button>
                          <button
                            onClick={() => showBackendNotice(`Reminder for ${p.invoiceNumber}`)}
                            className="p-1 rounded-lg border border-[#EBEDF5] dark:border-[#23284B] hover:bg-slate-100 dark:hover:bg-[#171B36] text-[#73788D] dark:text-[#9DA3BF] transition-colors"
                            title="Send reminder"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[#73788D] dark:text-[#9DA3BF] italic">
                    No invoices found matching your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

export default function StaffPaymentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#73788D]">Loading invoices...</div>}>
      <StaffPaymentsContent />
    </Suspense>
  );
}
