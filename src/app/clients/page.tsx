"use client";

import React, { useState, useMemo } from 'react';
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
  Calendar,
  IndianRupee,
  Activity,
  Send,
  Building2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';

export default function ClientsPage() {
  const { currentUser, clients, payments, staffList, addClient, updateClient, deleteClient, addClientActivity } = useCrm();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatusTab, setActiveStatusTab] = useState('ALL');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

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
    assignedStaffId: staffList[0]?.id || '',
    address: '',
  });

  const handleConfirmDeleteClient = async () => {
    if (!clientToDelete) return;
    const id = clientToDelete.id;
    setClientToDelete(null);
    if (selectedClient?.id === id) setSelectedClient(null);
    await deleteClient(id);
  };

  const tabCounts = useMemo(() => {
    return {
      ALL: clients.length,
      Active: clients.filter((c) => c.status === 'Active').length,
      Processing: clients.filter((c) => c.status === 'Processing').length,
      Inactive: clients.filter((c) => c.status === 'Inactive').length,
      Pending: clients.filter((c) => c.status === 'Pending' || c.status === 'Pending Payment').length,
    };
  }, [clients]);

function parseClientDueDate(dateStr?: string): number {
  if (!dateStr || !dateStr.trim()) return Infinity;
  const time = new Date(dateStr).getTime();
  return isNaN(time) ? Infinity : time;
}

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate } = useDateRangeFilter('all');

  const filteredClients = useMemo(() => {
    const list = clients.filter((client) => {
      const matchesSearch =
        client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (client.requirements && client.requirements.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesTab =
        activeStatusTab === 'ALL' ||
        client.status === activeStatusTab ||
        (activeStatusTab === 'Pending' && client.status === 'Pending Payment');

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
  }, [clients, searchQuery, activeStatusTab, dateFilter]);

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
      assignedStaffId: staffList[0]?.id || '',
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
    // refresh modal data
    const updated = clients.find((c) => c.id === selectedClient.id);
    if (updated) setSelectedClient({ ...updated });
  };

  const columns: Column<Client>[] = [
    {
      header: '#',
      headerClassName: 'w-12',
      cell: (_, idx) => (
        <span className="text-crm-slate font-medium text-xs">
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
            <div className="font-semibold text-crm-navy dark:text-[#F3F4F8] hover:text-crm-primary dark:hover:text-[#B47EFF] transition-colors">
              {client.name}
            </div>
            {client.requirements && (
              <div className="mt-0.5">
                <span className="text-[10px] px-1.5 py-0.5 text-[#743CF5] bg-[#F5F0FF] rounded font-medium">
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
          return <span className="text-xs text-crm-slate/50 italic">—</span>;
        }
        return (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F5F0FF] text-[#743CF5] border border-[#EDE5FF] text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5 text-[#743CF5]" />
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
          className="text-xs text-crm-slate hover:text-crm-primary font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-crm-slate/70 shrink-0" />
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
      headerClassName: 'w-20 text-right',
      cell: (client) => (
        <div className="inline-flex items-center justify-end gap-1">
          {currentUser.role === 'Admin' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setClientToDelete(client);
              }}
              title="Delete client"
              className="p-1.5 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedClient(client);
            }}
            className="p-1 rounded-md text-crm-slate hover:text-crm-navy hover:bg-slate-100 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AppShell title="Clients">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">Clients</h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            Active customer relationships and contracts
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
        </button>
      </div>

      {/* Summary Cards Grid */}
      <div className="mb-6">
        <FilterTabs
          variant="cards"
          activeKey={activeStatusTab}
          onChange={setActiveStatusTab}
          options={[
            {
              key: 'ALL',
              label: 'Total',
              count: tabCounts.ALL,
              icon: <Users className="w-4 h-4 text-blue-600" />,
            },
            {
              key: 'Active',
              label: 'Active',
              count: tabCounts.Active,
              icon: <CheckCircle className="w-4 h-4 text-emerald-600" />,
            },
            {
              key: 'Inactive',
              label: 'Inactive',
              count: tabCounts.Inactive,
              icon: <AlertCircle className="w-4 h-4 text-rose-600" />,
            },
            {
              key: 'Pending',
              label: 'Pending',
              count: tabCounts.Pending,
              icon: <Clock className="w-4 h-4 text-amber-600" />,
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
            placeholder="Search clients..."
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

      {/* Clients Data Table with Dedicated Mobile Cards */}
      <DataTable
        data={paginatedClients}
        columns={columns}
        keyExtractor={(item) => item.id}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        emptyMessage="No clients found"
        renderMobileCard={(client) => {
          const assignedStaff = staffList.find((s) => s.id === client.assignedStaffId);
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
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-[#1E2347] text-slate-700 dark:text-[#9DA3BF] border border-slate-200 dark:border-[#272E54] text-[10px] font-semibold">
                    <Calendar className="w-2.5 h-2.5 text-[#743CF5] dark:text-[#B47EFF]" />
                    <span>Due: {client.projectDueDate}</span>
                  </span>
                )}
              </div>

              {/* Row 3: Commercials Grid */}
              <div className="p-2 rounded-xl bg-[#F8F9FD] dark:bg-[#171B36] border border-[#EBEDF5] dark:border-[#272E54] grid grid-cols-3 gap-2 text-center text-[10px]">
                <div>
                  <span className="text-[#8E92BC] dark:text-[#73788D] block">Total</span>
                  <span className="font-bold text-[#17182D] dark:text-[#F3F4F8] text-[11px]">₹{totalVal.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-teal-700 dark:text-teal-300 block">Received</span>
                  <span className="font-bold text-teal-700 dark:text-teal-300 text-[11px]">₹{adv.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-rose-700 dark:text-rose-300 block">Balance</span>
                  <span className="font-bold text-rose-700 dark:text-rose-300 text-[11px]">₹{bal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Row 4: Phone & Staff */}
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 dark:border-[#23284B]">
                {client.phone ? (
                  <a
                    href={`tel:${client.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFFBF9] dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border border-[#D0F4EE] dark:border-teal-800/50 font-medium active:scale-95 transition-transform"
                  >
                    <Phone className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                    <span>{client.phone}</span>
                  </a>
                ) : (
                  <span className="text-[#8E92BC] dark:text-[#73788D] italic">No phone</span>
                )}

                {assignedStaff ? (
                  <span className="text-[#73788D] dark:text-[#9DA3BF]">
                    Staff: <span className="font-semibold text-[#17182D] dark:text-[#F3F4F8]">{assignedStaff.name}</span>
                  </span>
                ) : (
                  <span className="text-[#743CF5] dark:text-[#B47EFF] font-semibold">Activity & Details →</span>
                )}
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
        subtitle="Create a client record with project specifications"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateClient} className="space-y-4">
          {/* 1. Name */}
          <div>
            <label className="block text-xs font-semibold text-crm-navy mb-1">1. Client / Company Name *</label>
            <input
              type="text"
              required
              value={clientForm.name}
              onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
              placeholder="e.g. Apex Tech Ltd / John Doe"
              className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>

          {/* 2. Requirements (logo, graphic...) */}
          <div>
            <label className="block text-xs font-semibold text-crm-navy mb-1">
              2. Requirements (logo, graphic...) *
            </label>
            <input
              type="text"
              required
              value={clientForm.requirements}
              onChange={(e) => setClientForm({ ...clientForm, requirements: e.target.value })}
              placeholder="e.g. Logo Design, Graphic Branding, Social Media Creatives..."
              className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <span className="text-[10px] text-crm-slate">Quick add:</span>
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
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] text-crm-navy transition-colors"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Status: Processing, Active */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-crm-navy mb-1">3. Status *</label>
              <select
                value={clientForm.status}
                onChange={(e) => setClientForm({ ...clientForm, status: e.target.value as ClientStatus })}
                className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20 bg-white"
              >
                <option value="Processing">Processing</option>
                <option value="Active">Active</option>
                <option value="Pending Payment">Pending Payment</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy mb-1">Account Manager</label>
              <select
                value={clientForm.assignedStaffId}
                onChange={(e) => setClientForm({ ...clientForm, assignedStaffId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20 bg-white"
              >
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4. Total Project Amount & Advance */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-crm-border space-y-2.5">
            <div className="text-xs font-bold text-crm-navy flex items-center justify-between">
              <span>4. Project Commercials</span>
              {Number(clientForm.totalProjectAmount) > 0 && (
                <span className="text-[11px] font-semibold text-crm-primary">
                  Balance: ₹{Math.max(0, Number(clientForm.totalProjectAmount || 0) - Number(clientForm.advanceAmount || 0)).toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-crm-slate mb-1">Total Project Amount (₹) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={clientForm.totalProjectAmount}
                  onChange={(e) => setClientForm({ ...clientForm, totalProjectAmount: e.target.value })}
                  placeholder="e.g. 75000"
                  className="w-full px-3 py-1.5 text-xs border border-crm-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-crm-slate mb-1">- Advance Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  max={Number(clientForm.totalProjectAmount) || 0}
                  value={clientForm.advanceAmount}
                  onChange={(e) => setClientForm({ ...clientForm, advanceAmount: e.target.value })}
                  placeholder="e.g. 25000"
                  className="w-full px-3 py-1.5 text-xs border border-crm-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
                />
              </div>
            </div>
            {(clientFormError || Number(clientForm.advanceAmount) > Number(clientForm.totalProjectAmount || 0)) && (
              <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {clientFormError || 'Advance cannot be more than the total project amount'}
              </p>
            )}
          </div>

          {/* 5. Project Due Date & Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-crm-navy mb-1">5. Project Due Date *</label>
              <input
                type="date"
                required
                value={clientForm.projectDueDate}
                onChange={(e) => setClientForm({ ...clientForm, projectDueDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy mb-1">Phone Number</label>
              <input
                type="tel"
                value={clientForm.phone}
                onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                placeholder="+91 98451 00000"
                className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-crm-navy mb-1">Primary Email</label>
              <input
                type="email"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                placeholder="contact@company.com"
                className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy mb-1">Billing Address / City</label>
              <input
                type="text"
                value={clientForm.address}
                onChange={(e) => setClientForm({ ...clientForm, address: e.target.value })}
                placeholder="e.g. Bangalore, Karnataka"
                className="w-full px-3 py-2 text-xs border border-crm-border rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-crm-border flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 border border-crm-border text-xs font-semibold rounded-lg text-crm-slate hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-crm-primary text-white text-xs font-semibold rounded-lg hover:bg-crm-primaryHover shadow-sm"
            >
              Create Client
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
          subtitle={`Client since ${selectedClient.joinedDate}`}
          maxWidth="lg"
        >
          <div className="space-y-6">
            {/* Summary Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-crm-border text-xs">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-crm-navy">
                  <Building2 className="w-4 h-4 text-crm-primary" />
                  <span className="font-semibold">{selectedClient.company || selectedClient.name}</span>
                </div>
                <div className="flex items-center gap-2 text-crm-slate">
                  <Mail className="w-3.5 h-3.5" />
                  <a href={`mailto:${selectedClient.email}`} className="hover:underline">{selectedClient.email}</a>
                </div>
                <div className="flex items-center gap-2 text-crm-slate">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{selectedClient.phone}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-crm-slate">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{selectedClient.address}</span>
                </div>
                <div className="flex items-center gap-2 text-crm-slate">
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Lifetime Billed: <strong className="text-crm-navy font-semibold">₹{clientFinance(selectedClient, payments).billed.toLocaleString('en-IN')}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-crm-slate">Status:</span>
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
              <div className="p-3.5 bg-[#F8F9FD] rounded-xl border border-[#EBEDF5] space-y-2.5 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-[#EBEDF5]">
                  <span className="font-bold text-[#17182D]">Project Scope & Specifications</span>
                  {selectedClient.projectDueDate && (
                    <span className="text-[11px] font-semibold text-[#743CF5] bg-[#F5F0FF] px-2 py-0.5 rounded-md border border-[#EDE5FF]">
                      Due: {selectedClient.projectDueDate}
                    </span>
                  )}
                </div>
                {selectedClient.requirements && (
                  <div className="text-xs">
                    <span className="text-[#73788D] font-medium">Requirements: </span>
                    <span className="font-semibold text-[#17182D]">{selectedClient.requirements}</span>
                  </div>
                )}
                {(selectedClient.totalProjectAmount || selectedClient.advanceAmount || clientFinance(selectedClient, payments).paid > 0) ? (
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EBEDF5] text-center">
                    <div className="p-2 rounded-lg bg-white border border-[#EBEDF5]">
                      <div className="text-[10px] text-[#73788D] uppercase font-semibold">Total Amount</div>
                      <div className="font-bold text-[#17182D] text-xs">
                        ₹{(selectedClient.totalProjectAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#EBEDF5]">
                      <div className="text-[10px] text-emerald-700 uppercase font-semibold">Received</div>
                      <div className="font-bold text-emerald-700 text-xs">
                        ₹{clientFinance(selectedClient, payments).received.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-[#EBEDF5]">
                      <div className="text-[10px] text-amber-700 uppercase font-semibold">Balance Due</div>
                      <div className="font-bold text-amber-700 text-xs">
                        ₹{clientFinance(selectedClient, payments).balance.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* Quick Status Updater */}
            <div className="flex items-center justify-between p-3 border border-crm-border rounded-xl">
              <span className="text-xs font-semibold text-crm-navy">Account Status:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['Processing', 'Active', 'Pending Payment', 'Inactive'] as ClientStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      updateClient(selectedClient.id, { status: st });
                      setSelectedClient({ ...selectedClient, status: st });
                    }}
                    className={clsx(
                      'px-2.5 py-1 text-xs rounded-md font-medium border transition-all',
                      selectedClient.status === st
                        ? 'bg-crm-primary text-white border-crm-primary font-semibold'
                        : 'bg-white text-crm-slate border-crm-border hover:bg-slate-50'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Activity History Timeline */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold text-crm-navy uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-crm-primary" />
                  Activity History & Logs
                </h4>
              </div>

              {/* Log new activity */}
              <form onSubmit={handleAddActivity} className="space-y-2 mb-4 p-3 bg-slate-50 rounded-xl border border-crm-border">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={activityTitle}
                    onChange={(e) => setActivityTitle(e.target.value)}
                    placeholder="Log title (e.g. Discussed SLA terms)"
                    className="flex-1 px-3 py-1.5 text-xs border border-crm-border rounded-lg bg-white"
                  />
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value as ClientActivity['type'])}
                    className="w-28 px-2 py-1.5 text-xs border border-crm-border rounded-lg bg-white"
                  >
                    <option value="note">Note</option>
                    <option value="call">Call</option>
                    <option value="meeting">Meeting</option>
                    <option value="email">Email</option>
                    <option value="payment">Payment</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={activityDesc}
                    onChange={(e) => setActivityDesc(e.target.value)}
                    placeholder="Details / outcome description..."
                    className="flex-1 px-3 py-1.5 text-xs border border-crm-border rounded-lg bg-white"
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

              {/* Timeline list */}
              <div className="space-y-2.5 max-h-48 overflow-y-auto">
                {selectedClient.activities.length === 0 ? (
                  <p className="text-xs text-crm-slate italic">No logged activity yet.</p>
                ) : (
                  selectedClient.activities.map((act) => (
                    <div key={act.id} className="p-3 bg-white border border-crm-border rounded-xl shadow-xs text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-crm-navy">{act.title}</span>
                        <span className="text-[10px] text-crm-slate">{act.date}</span>
                      </div>
                      <p className="text-crm-slate text-[11px]">{act.description}</p>
                      <div className="mt-1 text-[10px] text-crm-primary font-medium">Logged by {act.user}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </FormDialog>
      )}
      {/* Delete Client Confirmation Modal */}
      <FormDialog
        isOpen={!!clientToDelete}
        onClose={() => setClientToDelete(null)}
        title="Confirm Delete Client"
        subtitle="This action will permanently delete the client and all its activity history."
      >
        {clientToDelete && (
          <div className="space-y-4">
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                Are you sure you want to delete client <strong className="font-bold">{clientToDelete.name}</strong> ({clientToDelete.company})?
              </div>
            </div>
            <div className="pt-2 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClientToDelete(null)}
                className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteClient}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
              >
                Delete Client
              </button>
            </div>
          </div>
        )}
      </FormDialog>
    </AppShell>
  );
}
