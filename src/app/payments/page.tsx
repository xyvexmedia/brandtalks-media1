"use client";

import React, { useState, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/ui/StatCard';
import { SearchInput } from '@/components/ui/SearchInput';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';
import { FilterButton, FilterTabs } from '@/components/ui/FilterControls';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PaymentStatusDropdown } from '@/components/payments/PaymentStatusDropdown';
import { FormDialog } from '@/components/ui/FormDialog';
import { Payment, PaymentStatus } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import {
  Plus,
  IndianRupee,
  Receipt,
  Clock,
  AlertCircle,
  Calendar,
  MoreVertical,
  Building,
  CheckCircle2,
  FileText,
  Send,
  Pencil,
  Trash2,
  Briefcase,
} from 'lucide-react';
import { clsx } from 'clsx';
import { financeSummary, formatDueDate, isOverdue, todayISO } from '@/lib/finance';

export default function PaymentsPage() {
  const { payments, clients, addPayment, updatePayment, deletePayment, showBackendNotice } = useCrm();

  const [topTab, setTopTab] = useState<'Overview' | 'Invoices' | 'Transactions'>('Overview');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Edit Payment State
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [editForm, setEditForm] = useState({
    clientId: '',
    company: '',
    serviceCategory: '',
    amount: '' as string | number,
    status: 'Pending' as PaymentStatus,
    date: '',
    dueDate: '',
    assignedStaffId: '',
  });
  const [formError, setFormError] = useState('');

  // Delete Payment State
  const [paymentToDelete, setPaymentToDelete] = useState<Payment | null>(null);

  // Shared finance rules: received = advance + PAID payments, balance = max(0, total - received)
  const summary = useMemo(() => financeSummary(clients, payments), [clients, payments]);
  const totalProjectValue = summary.total;
  const totalReceived = summary.received;
  const pendingAmount = summary.balance;
  const overdueAmount = summary.overdue;

  const statusCounts = useMemo(() => {
    return {
      ALL: payments.length,
      Paid: payments.filter((p) => p.status === 'Paid').length,
      Pending: payments.filter((p) => p.status === 'Pending').length,
      Overdue: payments.filter((p) => p.status === 'Overdue').length,
    };
  }, [payments]);

  // Add Payment form state
  const emptyPaymentForm = {
    clientId: '',
    serviceCategory: '',
    amount: '' as string | number,
    status: 'Pending' as PaymentStatus,
    dueDate: '',
  };
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);

  const validatePaymentInput = (amount: number, dueDate: string): string => {
    if (!Number.isFinite(amount) || amount <= 0) return 'Amount must be greater than 0';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return 'Please choose a valid due date';
    return '';
  };

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate } = useDateRangeFilter('all');

  // Filtered payments
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchesSearch =
        p.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.serviceCategory.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === 'ALL' || p.status === statusFilter;

      const matchesTopTab =
        topTab === 'Overview' ? true : topTab === 'Invoices' ? true : p.status === 'Paid';

      return matchesSearch && matchesStatus && matchesTopTab && matchesDate(p.date);
    });
  }, [payments, searchQuery, statusFilter, topTab, dateFilter]);

  const handleCreatePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === paymentForm.clientId);
    if (!client) {
      setFormError('Please select a client');
      return;
    }
    const amount = Number(paymentForm.amount);
    const err = validatePaymentInput(amount, paymentForm.dueDate);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');
    addPayment({
      clientId: client.id,
      company: client.company || client.name,
      serviceCategory: paymentForm.serviceCategory.trim(),
      amount,
      status: paymentForm.status,
      date: todayISO(),
      dueDate: paymentForm.dueDate,
      assignedStaffId: client.assignedStaffId,
    });
    setIsAddModalOpen(false);
    setPaymentForm(emptyPaymentForm);
  };

  const handleOpenEdit = (payment: Payment) => {
    setFormError('');
    setEditingPayment(payment);
    setEditForm({
      clientId: payment.clientId || '',
      company: payment.company,
      serviceCategory: payment.serviceCategory,
      amount: payment.amount,
      status: payment.status,
      date: payment.date,
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(payment.dueDate) ? payment.dueDate : '',
      assignedStaffId: payment.assignedStaffId || '',
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    const amount = Number(editForm.amount);
    const err = validatePaymentInput(amount, editForm.dueDate);
    if (err) {
      setFormError(err);
      return;
    }
    const client = clients.find((c) => c.id === editForm.clientId);
    setFormError('');
    updatePayment(editingPayment.id, {
      clientId: client ? client.id : editingPayment.clientId ?? null,
      company: client ? client.company || client.name : editingPayment.company,
      serviceCategory: editForm.serviceCategory.trim(),
      amount,
      status: editForm.status,
      date: editForm.date,
      dueDate: editForm.dueDate,
    });
    setEditingPayment(null);
  };

  const handleConfirmDelete = () => {
    if (!paymentToDelete) return;
    deletePayment(paymentToDelete.id);
    setPaymentToDelete(null);
  };

  return (
    <AppShell title="Payments">
      {/* Top Header & Overview/Invoices/Transactions Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">Payments</h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            Billing invoices, collections, and transactions overview
          </p>
        </div>

        {/* Top View Tabs matching reference */}
        <div className="flex items-center p-1 bg-white dark:bg-[#12152B] border border-crm-border dark:border-[#23284B] rounded-xl shadow-xs self-start sm:self-auto">
          {(['Overview', 'Invoices', 'Transactions'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setTopTab(tab)}
              className={clsx(
                'px-4 py-1.5 rounded-lg text-xs font-semibold transition-all',
                topTab === tab
                  ? 'bg-crm-primary text-white shadow-xs'
                  : 'text-crm-slate dark:text-[#9DA3BF] hover:text-crm-navy dark:hover:text-[#F3F4F8] hover:bg-slate-50 dark:hover:bg-[#1C2142]'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards Row (Total Project Value, Total Received, Pending Amount) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6">
        <StatCard
          label="Total Project Value"
          value={`₹${totalProjectValue.toLocaleString('en-IN')}`}
          subtext="Total contracted project value"
          icon={Briefcase}
          cardBgColor="bg-[#F5F0FF] dark:bg-[#743CF5]/15"
          cardBorderColor="border-[#EDE5FF] dark:border-[#743CF5]/30"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#743CF5] dark:text-[#C49BFF]"
        />
        <StatCard
          label="Total Received"
          value={`₹${totalReceived.toLocaleString('en-IN')}`}
          subtext="Cleared collections & advances"
          icon={CheckCircle2}
          cardBgColor="bg-[#EFFBF5] dark:bg-emerald-950/30"
          cardBorderColor="border-[#DCF6E8] dark:border-emerald-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <StatCard
          label="Pending Amount"
          value={`₹${pendingAmount.toLocaleString('en-IN')}`}
          subtext={overdueAmount > 0 ? `Includes ₹${overdueAmount.toLocaleString('en-IN')} overdue` : 'Balance awaiting payment'}
          icon={Clock}
          cardBgColor="bg-[#FFF1F2] dark:bg-rose-950/30"
          cardBorderColor="border-[#FFE4E6] dark:border-rose-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-rose-600 dark:text-rose-400"
        />
      </div>

      {/* Action Banner: Add Payment */}
      <div className="mb-6">
        <button
          onClick={() => {
            setFormError('');
            setIsAddModalOpen(true);
          }}
          className="w-full py-2.5 px-4 bg-crm-primary hover:bg-crm-primaryHover text-white font-semibold text-xs sm:text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Payment</span>
        </button>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search client, invoice..."
          />
          <FilterButton label="Filter" />
        </div>
        <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
      </div>

      {/* Status Filter Pills */}
      <div className="mb-4">
        <FilterTabs
          variant="pills"
          activeKey={statusFilter}
          onChange={setStatusFilter}
          options={[
            { key: 'ALL', label: 'All', count: statusCounts.ALL },
            { key: 'Paid', label: 'Paid', count: statusCounts.Paid },
            { key: 'Pending', label: 'Pending', count: statusCounts.Pending },
            { key: 'Overdue', label: 'Overdue', count: statusCounts.Overdue },
          ]}
        />
      </div>

      {/* Payments List / Cards matching the design */}
      <div className="space-y-3">
        {filteredPayments.map((p) => {
          const initials = p.company.slice(0, 2).toUpperCase();
          return (
            <div
              key={p.id}
              className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-4 shadow-crm hover:shadow-crmHover transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] font-bold text-xs flex items-center justify-center shrink-0 border border-[#EDE5FF] dark:border-[#743CF5]/30">
                  {initials}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-crm-navy dark:text-[#F3F4F8]">{p.company}</h4>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
                    <span className="font-mono font-medium text-crm-navy dark:text-[#F3F4F8]">{p.invoiceNumber}</span>
                    <span>•</span>
                    <span>{p.date}</span>
                    <span>•</span>
                    <span className="text-[#4B5563] dark:text-[#9DA3BF] font-medium">{p.serviceCategory}</span>
                    <span>•</span>
                    <span>Due {formatDueDate(p.dueDate)}</span>
                    {isOverdue(p.dueDate, p.status === 'Paid') && (
                      <span className="px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase tracking-wide">
                        Overdue
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-[#23284B]">
                <div className="text-right">
                  <div className="text-base sm:text-lg font-bold text-crm-navy dark:text-[#F3F4F8]">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <PaymentStatusDropdown
                    status={p.status}
                    onChange={(newStatus) => updatePayment(p.id, { status: newStatus })}
                  />

                  {/* Edit and Delete Actions */}
                  <div className="flex items-center gap-1 bg-[#F8F9FD] dark:bg-[#171B36] border border-[#EBEDF5] dark:border-[#23284B] rounded-lg p-0.5 ml-1">
                    <button
                      onClick={() => handleOpenEdit(p)}
                      className="p-1.5 rounded-md text-[#73788D] dark:text-[#9DA3BF] hover:text-[#743CF5] dark:hover:text-[#B47EFF] hover:bg-white dark:hover:bg-[#1E2347] transition-all shadow-2xs"
                      title="Edit Payment"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setPaymentToDelete(p)}
                      className="p-1.5 rounded-md text-[#73788D] dark:text-[#9DA3BF] hover:text-rose-600 hover:bg-white dark:hover:bg-[#1E2347] transition-all shadow-2xs"
                      title="Delete Payment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filteredPayments.length === 0 && (
          <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-12 text-center text-crm-slate dark:text-[#9DA3BF]">
            <Receipt className="w-8 h-8 text-crm-slate/40 dark:text-[#9DA3BF]/40 mx-auto mb-2" />
            <p className="font-semibold text-crm-navy dark:text-[#F3F4F8]">No payments found</p>
            <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-1">Try clearing your search or status filter</p>
          </div>
        )}
      </div>

      {/* Add Payment Modal */}
      <FormDialog
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Record New Payment"
        subtitle="Create an invoice or record incoming remittance"
      >
        <form onSubmit={handleCreatePayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Client / Company *</label>
            <select
              required
              value={paymentForm.clientId}
              onChange={(e) => setPaymentForm({ ...paymentForm, clientId: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
            >
              <option value="">{clients.length ? 'Select a client' : 'No clients yet — add a client first'}</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.company && c.company !== c.name ? `${c.name} (${c.company})` : c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Service / Description *</label>
              <input
                type="text"
                required
                value={paymentForm.serviceCategory}
                onChange={(e) => setPaymentForm({ ...paymentForm, serviceCategory: e.target.value })}
                placeholder="e.g. Cloud Maintenance"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                min={1}
                step="any"
                inputMode="decimal"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                placeholder="0"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Status</label>
              <select
                value={paymentForm.status}
                onChange={(e) => setPaymentForm({ ...paymentForm, status: e.target.value as PaymentStatus })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Due Date *</label>
              <input
                type="date"
                required
                value={paymentForm.dueDate}
                onChange={(e) => setPaymentForm({ ...paymentForm, dueDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{formError}</p>
          )}
          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-crm-primary text-white text-xs font-semibold rounded-lg hover:bg-crm-primaryHover shadow-sm"
            >
              Save Payment
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Edit Payment Modal */}
      <FormDialog
        isOpen={!!editingPayment}
        onClose={() => setEditingPayment(null)}
        title={`Edit Payment (${editingPayment?.invoiceNumber})`}
        subtitle="Update payment details, amount or status"
      >
        {editingPayment && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Client *</label>
              <select
                value={editForm.clientId}
                onChange={(e) => setEditForm({ ...editForm, clientId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              >
                <option value="">{editForm.company || 'Select a client'}</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company && c.company !== c.name ? `${c.name} (${c.company})` : c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Service / Description *</label>
                <input
                  type="text"
                  required
                  value={editForm.serviceCategory}
                  onChange={(e) => setEditForm({ ...editForm, serviceCategory: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  step="any"
                  inputMode="decimal"
                  value={editForm.amount}
                  onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as PaymentStatus })}
                  className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Invoice Date</label>
                <input
                  type="text"
                  value={editForm.date}
                  onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                  placeholder="e.g. Oct 15, 2024"
                  className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Due Date *</label>
                <input
                  type="date"
                  required
                  value={editForm.dueDate}
                  onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{formError}</p>
            )}
            <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPayment(null)}
                className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-crm-primary text-white text-xs font-semibold rounded-lg hover:bg-crm-primaryHover shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </FormDialog>

      {/* Delete Payment Confirmation Modal */}
      <FormDialog
        isOpen={!!paymentToDelete}
        onClose={() => setPaymentToDelete(null)}
        title="Confirm Delete Payment"
        subtitle="This action will permanently delete the invoice from payment records."
      >
        {paymentToDelete && (
          <div className="space-y-4">
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                Are you sure you want to delete invoice <strong className="font-bold">{paymentToDelete.invoiceNumber}</strong> for <strong className="font-bold">{paymentToDelete.company}</strong> in the amount of <strong className="font-bold">₹{paymentToDelete.amount.toLocaleString('en-IN')}</strong>?
              </div>
            </div>

            <div className="pt-2 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentToDelete(null)}
                className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
              >
                Delete Payment
              </button>
            </div>
          </div>
        )}
      </FormDialog>
    </AppShell>
  );
}
