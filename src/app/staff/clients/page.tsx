"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { SearchInput } from '@/components/ui/SearchInput';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';
import { FilterTabs, FilterButton } from '@/components/ui/FilterControls';
import { DataTable, Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ClientStatusDropdown } from '@/components/clients/ClientStatusDropdown';
import { FormDialog } from '@/components/ui/FormDialog';
import { Client, ClientStatus, ClientActivity } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import { clientFinance } from '@/lib/finance';
import {
  Plus,
  Users,
  CheckCircle,
  Clock,
  MoreVertical,
  Mail,
  Phone,
  MapPin,
  Activity,
  Send,
  Building2,
  AlertCircle,
  CreditCard,
  IndianRupee,
  Tag,
  Calendar,
  Briefcase,
} from 'lucide-react';
import { clsx } from 'clsx';

function StaffClientsContent() {
  const { currentUser, clients, payments, addClient, updateClient, addClientActivity } = useCrm();

  const searchParams = useSearchParams();
  const initialStatus = searchParams?.get('status') || 'ALL';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatusTab, setActiveStatusTab] = useState(initialStatus);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    const statusParam = searchParams?.get('status');
    if (statusParam) {
      setActiveStatusTab(statusParam);
    }
  }, [searchParams]);

  // New Activity form
  const [activityTitle, setActivityTitle] = useState('');
  const [activityDesc, setActivityDesc] = useState('');
  const [activityType, setActivityType] = useState<ClientActivity['type']>('note');

  // Add Client form
  const [clientFormError, setClientFormError] = useState('');
  const [clientForm, setClientForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    requirements: '',
    status: 'Processing' as ClientStatus,
    totalProjectAmount: '' as string | number,
    advanceAmount: '' as string | number,
    projectDueDate: '',
    address: '',
  });

  const staffId = currentUser.id;
  const myAssignedClients = useMemo(() => {
    return clients.filter((c) => c.assignedStaffId === staffId);
  }, [clients, staffId]);

  const tabCounts = useMemo(() => {
    return {
      ALL: myAssignedClients.length,
      Processing: myAssignedClients.filter((c) => c.status === 'Processing').length,
      Active: myAssignedClients.filter((c) => c.status === 'Active').length,
      Inactive: myAssignedClients.filter((c) => c.status === 'Inactive').length,
      'Pending Payment': myAssignedClients.filter(
        (c) => c.status === 'Pending Payment' || c.status === 'Pending'
      ).length,
    };
  }, [myAssignedClients]);

function parseClientDueDate(dateStr?: string): number {
  if (!dateStr || !dateStr.trim()) return Infinity;
  const time = new Date(dateStr).getTime();
  return isNaN(time) ? Infinity : time;
}

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate } = useDateRangeFilter('all');

  const filteredClients = useMemo(() => {
    const list = myAssignedClients.filter((client) => {
      const matchesSearch =
        client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (client.requirements && client.requirements.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesTab =
        activeStatusTab === 'ALL' ||
        client.status === activeStatusTab ||
        (activeStatusTab === 'Pending Payment' && client.status === 'Pending');

      return matchesSearch && matchesTab && matchesDate(client.joinedDate);
    });

    // Closest due company automatically comes first
    return list.sort((a, b) => {
      const timeA = parseClientDueDate(a.projectDueDate);
      const timeB = parseClientDueDate(b.projectDueDate);
      if (timeA !== timeB) {
        return timeA - timeB;
      }
      return a.name.localeCompare(b.name);
    });
  }, [myAssignedClients, searchQuery, activeStatusTab, dateFilter]);

  const totalPages = Math.ceil(filteredClients.length / pageSize) || 1;
  const paginatedClients = filteredClients.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.name) return;
    const totalAmt = Number(clientForm.totalProjectAmount) || 0;
    const advanceAmt = Number(clientForm.advanceAmount) || 0;
    if (totalAmt < 0 || advanceAmt < 0) {
      setClientFormError('Amounts cannot be negative');
      return;
    }
    if (advanceAmt > totalAmt) {
      setClientFormError('Advance cannot be more than the total project amount');
      return;
    }
    setClientFormError('');
    addClient({
      ...clientForm,
      totalProjectAmount: Number(clientForm.totalProjectAmount) || 0,
      advanceAmount: Number(clientForm.advanceAmount) || 0,
      assignedStaffId: staffId,
    });
    setIsAddModalOpen(false);
    setClientForm({
      name: '',
      company: '',
      email: '',
      phone: '',
      requirements: '',
      status: 'Processing',
      totalProjectAmount: '',
      advanceAmount: '',
      projectDueDate: '',
      address: '',
    });
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !activityTitle.trim()) return;
    addClientActivity(selectedClient.id, {
      title: activityTitle.trim(),
      description: activityDesc.trim() || 'No description provided',
      type: activityType,
    });
    setActivityTitle('');
    setActivityDesc('');
    const updated = clients.find((c) => c.id === selectedClient.id);
    if (updated) setSelectedClient({ ...updated });
  };

  const columns: Column<Client>[] = [
    {
      header: '#',
      headerClassName: 'w-12',
      cell: (_, idx) => (
        <span className="text-crm-slate dark:text-[#9DA3BF] font-medium text-xs">
          {(currentPage - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      header: 'Name',
      cell: (client) => (
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => setSelectedClient(client)}
        >
          <div
            className={clsx(
              'w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs',
              client.avatarBg
            )}
          >
            {client.initials}
          </div>
          <div>
            <div className="font-semibold text-crm-navy dark:text-[#F3F4F8] hover:text-crm-primary dark:hover:text-[#8E5CFF] transition-colors">
              {client.name}
            </div>
            {client.requirements && (
              <div className="mt-0.5">
                <span className="text-[10px] px-1.5 py-0.5 text-[#743CF5] dark:text-[#B47EFF] bg-[#F5F0FF] dark:bg-[#743CF5]/20 rounded font-medium">
                  {client.requirements}
                </span>
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      header: 'Project Due Date',
      cell: (client) => {
        if (!client.projectDueDate) {
          return <span className="text-xs text-crm-slate/50 dark:text-[#9DA3BF]/50 italic">—</span>;
        }
        return (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] border border-[#EDE5FF] dark:border-[#743CF5]/30 text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5 text-[#743CF5] dark:text-[#B47EFF]" />
            <span>{client.projectDueDate}</span>
          </div>
        );
      },
    },
    {
      header: 'Phone Number',
      cell: (client) => (
        <a
          href={`tel:${client.phone}`}
          onClick={(e) => e.stopPropagation()}
          className="text-xs text-crm-slate dark:text-[#9DA3BF] hover:text-crm-primary dark:hover:text-[#8E5CFF] font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-crm-slate/70 dark:text-[#9DA3BF]/70 shrink-0" />
          <span>{client.phone}</span>
        </a>
      ),
    },
    {
      header: 'Status',
      cell: (client) => (
        <ClientStatusDropdown
          status={client.status}
          onChange={(newStatus) => updateClient(client.id, { status: newStatus })}
        />
      ),
    },
    {
      header: '',
      headerClassName: 'w-10 text-right',
      cell: (client) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedClient(client);
          }}
          className="p-1 rounded-md text-crm-slate dark:text-[#9DA3BF] hover:text-crm-navy dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#171B36] transition-colors"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <AppShell title="My Clients" isStaffMode={true}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">My Clients</h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            Accounts and active relationships managed by {currentUser.name}
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="mb-6">
        <FilterTabs
          variant="cards"
          activeKey={activeStatusTab}
          onChange={(key) => setActiveStatusTab((prev) => (prev === key ? 'ALL' : key))}
          options={[
            {
              key: 'ALL',
              label: 'All',
              count: tabCounts.ALL,
              icon: <Users className="w-4 h-4 text-[#743CF5] dark:text-[#B47EFF]" />,
            },
            {
              key: 'Processing',
              label: 'Processing',
              count: tabCounts.Processing,
              icon: <Briefcase className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
            },
            {
              key: 'Active',
              label: 'Active',
              count: tabCounts.Active,
              icon: <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
            },
            {
              key: 'Inactive',
              label: 'Inactive',
              count: tabCounts.Inactive,
              icon: <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
            },
            {
              key: 'Pending Payment',
              label: 'Pending Payment',
              count: tabCounts['Pending Payment'],
              icon: <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
            },
          ]}
        />
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search my clients..."
          />
          <FilterButton label="Filter" />
        </div>
        <DateRangeFilter
          value={dateFilter}
          onChange={(next) => {
            setDateFilter(next);
            setCurrentPage(1);
          }}
        />
      </div>

      {/* Table with Dedicated Mobile Cards */}
      <DataTable
        data={paginatedClients}
        columns={columns}
        keyExtractor={(item) => item.id}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        emptyMessage="No assigned clients found"
        renderMobileCard={(client) => {
          const fin = clientFinance(client, payments);
          const totalVal = fin.total;
          const adv = fin.received;
          const bal = fin.balance;

          return (
            <div
              onClick={() => setSelectedClient(client)}
              className="space-y-2.5 cursor-pointer"
            >
              {/* Row 1: Avatar, Name, Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={clsx(
                      'w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs',
                      client.avatarBg
                    )}
                  >
                    {client.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-crm-navy dark:text-[#F3F4F8] truncate hover:text-[#743CF5] dark:hover:text-[#B47EFF] transition-colors">
                      {client.name}
                    </div>
                    <div className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] truncate">
                      {client.company}
                    </div>
                  </div>
                </div>

                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                  <ClientStatusDropdown
                    status={client.status}
                    onChange={(newStatus) => updateClient(client.id, { status: newStatus })}
                    align="right"
                  />
                </div>
              </div>

              {/* Row 2: Requirements & Due Date */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {client.requirements && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] border border-[#EDE5FF] dark:border-[#743CF5]/30 truncate max-w-[190px]">
                    {client.requirements}
                  </span>
                )}
                {client.projectDueDate && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[#171B36] text-slate-700 dark:text-[#F3F4F8] border border-slate-200 dark:border-[#23284B] text-[10px] font-semibold">
                    <Calendar className="w-2.5 h-2.5 text-[#743CF5] dark:text-[#B47EFF]" />
                    <span>Due: {client.projectDueDate}</span>
                  </span>
                )}
              </div>

              {/* Row 3: Commercials Grid */}
              <div className="p-2 rounded-xl bg-[#F8F9FD] dark:bg-[#171B36] border border-[#EBEDF5] dark:border-[#23284B] grid grid-cols-3 gap-2 text-center text-[10px]">
                <div>
                  <span className="text-[#8E92BC] dark:text-[#9DA3BF] block">Total</span>
                  <span className="font-bold text-[#17182D] dark:text-[#F3F4F8] text-[11px]">₹{totalVal.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-teal-700 dark:text-teal-400 block">Received</span>
                  <span className="font-bold text-teal-700 dark:text-teal-400 text-[11px]">₹{adv.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-rose-700 dark:text-rose-400 block">Balance</span>
                  <span className="font-bold text-rose-700 dark:text-rose-400 text-[11px]">₹{bal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Row 4: Phone & Action */}
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 dark:border-[#23284B]">
                {client.phone ? (
                  <a
                    href={`tel:${client.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFFBF9] dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border border-[#D0F4EE] dark:border-teal-800/40 font-medium active:scale-95 transition-transform"
                  >
                    <Phone className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                    <span>{client.phone}</span>
                  </a>
                ) : (
                  <span className="text-[#8E92BC] dark:text-[#9DA3BF] italic">No phone</span>
                )}

                <span className="text-[#743CF5] dark:text-[#B47EFF] font-semibold text-[11px]">
                  Activities & Specs →
                </span>
              </div>
            </div>
          );
        }}
      />

      {/* Add Client Modal */}
      <FormDialog
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Client"
        subtitle="Record client project details, scope, and initial commercial terms"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateClient} className="space-y-4">
          {/* 1. Name */}
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              1. Client / Company Name *
            </label>
            <input
              type="text"
              required
              value={clientForm.name}
              onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
              placeholder="e.g. Acme Corp / John Doe"
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
            />
          </div>

          {/* 2. Requirements (logo, graphic...) */}
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              2. Requirements (logo, graphic...) *
            </label>
            <input
              type="text"
              required
              value={clientForm.requirements}
              onChange={(e) => setClientForm({ ...clientForm, requirements: e.target.value })}
              placeholder="e.g. Logo Design, Graphic Branding, Social Media Creatives..."
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
            />
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <span className="text-[10px] text-crm-slate dark:text-[#9DA3BF]">Quick add:</span>
              {['Logo', 'Graphic Design', 'Brand Identity', 'Website', 'Packaging'].map((tag) => (
                <button
                  type="button"
                  key={tag}
                  onClick={() => {
                    const current = clientForm.requirements;
                    setClientForm({
                      ...clientForm,
                      requirements: current ? `${current}, ${tag}` : tag,
                    });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#171B36] hover:bg-slate-200 dark:hover:bg-[#23284B] text-[10px] text-crm-navy dark:text-[#F3F4F8] border border-slate-200 dark:border-[#23284B] transition-colors"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Status: Processing, Active */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">3. Status *</label>
              <select
                value={clientForm.status}
                onChange={(e) => setClientForm({ ...clientForm, status: e.target.value as ClientStatus })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              >
                <option value="Processing">Processing</option>
                <option value="Active">Active</option>
                <option value="Pending Payment">Pending Payment</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Primary Email</label>
              <input
                type="email"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                placeholder="contact@company.com"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
          </div>

          {/* 4. Total Project Amount & Advance */}
          <div className="p-3.5 bg-slate-50 dark:bg-[#171B36] rounded-xl border border-crm-border dark:border-[#23284B] space-y-2.5">
            <div className="text-xs font-bold text-crm-navy dark:text-[#F3F4F8] flex items-center justify-between">
              <span>4. Project Commercials</span>
              {Number(clientForm.totalProjectAmount) > 0 && (
                <span className="text-[11px] font-semibold text-crm-primary dark:text-[#B47EFF]">
                  Balance: ₹{Math.max(0, Number(clientForm.totalProjectAmount || 0) - Number(clientForm.advanceAmount || 0)).toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-crm-slate dark:text-[#9DA3BF] mb-1">Total Project Amount (₹) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={clientForm.totalProjectAmount}
                  onChange={(e) => setClientForm({ ...clientForm, totalProjectAmount: e.target.value })}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-1.5 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#12152B] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-crm-slate dark:text-[#9DA3BF] mb-1">- Advance Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  max={Number(clientForm.totalProjectAmount) || 0}
                  value={clientForm.advanceAmount}
                  onChange={(e) => setClientForm({ ...clientForm, advanceAmount: e.target.value })}
                  placeholder="e.g. 15000"
                  className="w-full px-3 py-1.5 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#12152B] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
              </div>
            </div>
            {(clientFormError || Number(clientForm.advanceAmount) > Number(clientForm.totalProjectAmount || 0)) && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {clientFormError || 'Advance cannot be more than the total project amount'}
              </p>
            )}
          </div>

          {/* 5. Project Due Date & Contact Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">5. Project Due Date *</label>
              <input
                type="date"
                required
                value={clientForm.projectDueDate}
                onChange={(e) => setClientForm({ ...clientForm, projectDueDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Phone Number</label>
              <input
                type="tel"
                value={clientForm.phone}
                onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                placeholder="+91 98451 00000"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Billing Address / City</label>
            <input
              type="text"
              value={clientForm.address}
              onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
              placeholder="e.g. Calicut, Kerala"
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
            />
          </div>

          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#171B36]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-crm-primary text-white text-xs font-semibold rounded-lg hover:bg-crm-primaryHover shadow-sm"
            >
              Save Client
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Client Detail View Modal */}
      {selectedClient && (
        <FormDialog
          isOpen={!!selectedClient}
          onClose={() => setSelectedClient(null)}
          title={selectedClient.name}
          subtitle={`Managed client since ${selectedClient.joinedDate}`}
          maxWidth="lg"
        >
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-[#171B36] rounded-xl border border-crm-border dark:border-[#23284B] text-xs">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-crm-navy dark:text-[#F3F4F8]">
                  <Building2 className="w-4 h-4 text-crm-primary dark:text-[#B47EFF]" />
                  <span className="font-semibold">{selectedClient.company || selectedClient.name}</span>
                </div>
                <div className="flex items-center gap-2 text-crm-slate dark:text-[#9DA3BF]">
                  <Mail className="w-3.5 h-3.5 text-crm-slate dark:text-[#9DA3BF]" />
                  <a href={`mailto:${selectedClient.email}`} className="hover:underline">{selectedClient.email}</a>
                </div>
                <div className="flex items-center gap-2 text-crm-slate dark:text-[#9DA3BF]">
                  <Phone className="w-3.5 h-3.5 text-crm-slate dark:text-[#9DA3BF]" />
                  <span>{selectedClient.phone}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-crm-slate dark:text-[#9DA3BF]">
                  <MapPin className="w-3.5 h-3.5 text-crm-slate dark:text-[#9DA3BF]" />
                  <span>{selectedClient.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-crm-slate dark:text-[#9DA3BF]">Status:</span>
                  <ClientStatusDropdown
                    status={selectedClient.status}
                    onChange={(newStatus) => {
                      updateClient(selectedClient.id, { status: newStatus });
                      setSelectedClient({ ...selectedClient, status: newStatus });
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Project Specifications & Financials */}
            {(selectedClient.requirements || selectedClient.totalProjectAmount || selectedClient.projectDueDate) && (
              <div className="p-3.5 bg-[#F8F9FD] dark:bg-[#171B36] rounded-xl border border-[#EBEDF5] dark:border-[#23284B] space-y-2.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-[#EBEDF5] dark:border-[#23284B]">
                  <span className="font-bold text-[#17182D] dark:text-[#F3F4F8]">Project Scope & Specifications</span>
                  {selectedClient.projectDueDate && (
                    <span className="text-[11px] font-semibold text-[#743CF5] dark:text-[#B47EFF] bg-[#F5F0FF] dark:bg-[#743CF5]/20 px-2 py-0.5 rounded-md border border-[#EDE5FF] dark:border-[#743CF5]/30">
                      Due: {selectedClient.projectDueDate}
                    </span>
                  )}
                </div>
                {selectedClient.requirements && (
                  <div className="text-xs">
                    <span className="text-[#73788D] dark:text-[#9DA3BF] font-medium">Requirements: </span>
                    <span className="font-semibold text-[#17182D] dark:text-[#F3F4F8]">{selectedClient.requirements}</span>
                  </div>
                )}
                {(selectedClient.totalProjectAmount || selectedClient.advanceAmount || clientFinance(selectedClient, payments).paid > 0) ? (
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EBEDF5] dark:border-[#23284B] text-center">
                    <div className="p-2 rounded-lg bg-white dark:bg-[#12152B] border border-[#EBEDF5] dark:border-[#23284B]">
                      <div className="text-[10px] text-[#73788D] dark:text-[#9DA3BF] uppercase font-semibold">Total Amount</div>
                      <div className="font-bold text-[#17182D] dark:text-[#F3F4F8] text-xs">
                        ₹{(selectedClient.totalProjectAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-[#12152B] border border-[#EBEDF5] dark:border-[#23284B]">
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-semibold">Received</div>
                      <div className="font-bold text-emerald-700 dark:text-emerald-400 text-xs">
                        ₹{clientFinance(selectedClient, payments).received.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-[#12152B] border border-[#EBEDF5] dark:border-[#23284B]">
                      <div className="text-[10px] text-amber-700 dark:text-amber-400 uppercase font-semibold">Balance Due</div>
                      <div className="font-bold text-amber-700 dark:text-amber-400 text-xs">
                        ₹{clientFinance(selectedClient, payments).balance.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Quick Status Updater */}
            <div className="flex items-center justify-between p-3 border border-crm-border dark:border-[#23284B] rounded-xl">
              <span className="text-xs font-semibold text-crm-navy dark:text-[#F3F4F8]">Account Status:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['Processing', 'Active', 'Pending Payment', 'Inactive'] as ClientStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      updateClient(selectedClient.id, { status: st });
                      setSelectedClient({ ...selectedClient, status: st });
                    }}
                    className={clsx(
                      'px-2.5 py-1 rounded-md text-xs font-medium border transition-colors',
                      selectedClient.status === st
                        ? 'bg-crm-primary text-white border-crm-primary shadow-xs'
                        : 'bg-white dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF] border-crm-border dark:border-[#23284B] hover:bg-slate-50 dark:hover:bg-[#23284B] hover:text-crm-navy dark:hover:text-[#F3F4F8]'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Activity History */}
            <div>
              <h4 className="text-xs font-bold text-crm-navy dark:text-[#F3F4F8] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-crm-primary dark:text-[#B47EFF]" />
                Activity History
              </h4>

              <form onSubmit={handleAddActivity} className="space-y-2 mb-4 p-3 bg-slate-50 dark:bg-[#171B36] rounded-xl border border-crm-border dark:border-[#23284B]">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={activityTitle}
                    onChange={(e) => setActivityTitle(e.target.value)}
                    placeholder="Log title (e.g. Quarterly review)"
                    className="flex-1 px-3 py-1.5 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#12152B] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                  />
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as ClientActivity['type'])}
                    className="w-24 px-2 py-1.5 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#12152B] text-[#17182D] dark:text-[#F3F4F8]"
                  >
                    <option value="note">Note</option>
                    <option value="call">Call</option>
                    <option value="meeting">Meeting</option>
                    <option value="email">Email</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={activityDesc}
                    onChange={(e) => setActivityDesc(e.target.value)}
                    placeholder="Details / discussion summary..."
                    className="flex-1 px-3 py-1.5 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#12152B] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-crm-primary text-white text-xs font-semibold rounded-lg hover:bg-crm-primaryHover flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    <span>Log</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedClient.activities.map((act) => (
                  <div key={act.id} className="p-3 bg-white dark:bg-[#171B36] border border-crm-border dark:border-[#23284B] rounded-xl text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-crm-navy dark:text-[#F3F4F8]">{act.title}</span>
                      <span className="text-[10px] text-crm-slate dark:text-[#9DA3BF]">{act.date}</span>
                    </div>
                    <p className="text-crm-slate dark:text-[#9DA3BF] text-[11px]">{act.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FormDialog>
      )}
    </AppShell>
  );
}

export default function StaffClientsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#73788D]">Loading clients...</div>}>
      <StaffClientsContent />
    </Suspense>
  );
}
