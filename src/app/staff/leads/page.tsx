"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { SearchInput } from '@/components/ui/SearchInput';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';
import { FilterTabs, FilterButton } from '@/components/ui/FilterControls';
import { DataTable, Column } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LeadStatusDropdown } from '@/components/leads/LeadStatusDropdown';
import { FormDialog } from '@/components/ui/FormDialog';
import { Lead, LeadStatus } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import {
  Plus,
  Users,
  Sparkles,
  PhoneCall,
  CheckCircle,
  MoreVertical,
  Building,
  Mail,
  Phone,
  MessageSquare,
  Clock,
  Send,
  XCircle,
} from 'lucide-react';
import { clsx } from 'clsx';

function StaffLeadsContent() {
  const {
    currentUser,
    leads,
    addLead,
    updateLead,
    addLeadNote,
    addLeadFollowUp,
    toggleLeadFollowUp,
  } = useCrm();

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
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [editingLeadValue, setEditingLeadValue] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const activeSelectedLead = useMemo(() => {
    if (!selectedLead) return null;
    return leads.find((l) => l.id === selectedLead.id) || selectedLead;
  }, [leads, selectedLead]);

  // New Note / FollowUp input state
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newFollowUpTitle, setNewFollowUpTitle] = useState('');
  const [newFollowUpDate, setNewFollowUpDate] = useState('');

  // Add Lead form
  const [leadForm, setLeadForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    status: 'New' as LeadStatus,
    value: '',
    source: '',
  });

  // Only leads assigned to current staff user
  const staffId = currentUser.id || 'staff-2';
  const myAssignedLeads = useMemo(() => {
    return leads.filter((l) => l.assignedStaffId === staffId);
  }, [leads, staffId]);

  // Tab counts
  const tabCounts = useMemo(() => {
    return {
      ALL: myAssignedLeads.length,
      Contacted: myAssignedLeads.filter((l) => l.status === 'Contacted').length,
      Interested: myAssignedLeads.filter((l) => l.status === 'Interested').length,
      FollowUp: myAssignedLeads.filter((l) => l.status === 'Follow Up').length,
      NotInterested: myAssignedLeads.filter((l) => l.status === 'Not Interested').length,
      Success: myAssignedLeads.filter((l) => l.status === 'Success').length,
    };
  }, [myAssignedLeads]);

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate } = useDateRangeFilter('all');

  const filteredLeads = useMemo(() => {
    return myAssignedLeads.filter((lead) => {
      const matchesSearch =
        lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTab =
        activeStatusTab === 'ALL' || lead.status === activeStatusTab;

      return matchesSearch && matchesTab && matchesDate(lead.date);
    });
  }, [myAssignedLeads, searchQuery, activeStatusTab, dateFilter]);

  const totalPages = Math.ceil(filteredLeads.length / pageSize) || 1;
  const paginatedLeads = filteredLeads.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name || !leadForm.company) return;
    await addLead({
      ...leadForm,
      assignedStaffId: staffId,
      value: leadForm.value === '' ? 0 : Number(leadForm.value),
    });
    setIsAddModalOpen(false);
    setLeadForm({
      name: '',
      company: '',
      email: '',
      phone: '',
      status: 'New',
      value: '',
      source: '',
    });
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSelectedLead || !newNoteContent.trim()) return;
    await addLeadNote(activeSelectedLead.id, newNoteContent.trim());
    setNewNoteContent('');
  };

  const handleAddFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSelectedLead || !newFollowUpTitle.trim()) return;
    await addLeadFollowUp(
      activeSelectedLead.id,
      newFollowUpTitle.trim(),
      newFollowUpDate || new Date().toISOString().slice(0, 10)
    );
    setNewFollowUpTitle('');
    setNewFollowUpDate('');
  };

  const columns: Column<Lead>[] = [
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
      cell: (lead) => (
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => setSelectedLead(lead)}
        >
          <div
            className={clsx(
              'w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs',
              lead.avatarBg
            )}
          >
            {lead.initials}
          </div>
          <div>
            <div className="font-semibold text-crm-navy dark:text-[#F3F4F8] hover:text-crm-primary dark:hover:text-[#8E5CFF] transition-colors">
              {lead.name}
            </div>
            <div className="text-[11px] text-crm-slate dark:text-[#9DA3BF] flex items-center gap-1 mt-0.5">
              <Building className="w-3 h-3 text-crm-slate/70 dark:text-[#9DA3BF]/70 shrink-0" />
              <span>{lead.company}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Phone Number',
      cell: (lead) => (
        <a
          href={`tel:${lead.phone}`}
          onClick={(e) => e.stopPropagation()}
          className="text-crm-navy dark:text-[#F3F4F8] font-medium flex items-center gap-1.5 hover:text-crm-primary dark:hover:text-[#8E5CFF] transition-colors text-xs"
        >
          <Phone className="w-3.5 h-3.5 text-crm-slate dark:text-[#9DA3BF] shrink-0" />
          <span>{lead.phone || '—'}</span>
        </a>
      ),
    },
    {
      header: 'Source',
      cell: (lead) => {
        const source = lead.source || 'Website';
        const sourceStyles: Record<string, string> = {
          Website: 'bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] border-[#EDE5FF] dark:border-[#743CF5]/30',
          Social: 'bg-[#EFFBF5] dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 border-[#DCF6E8] dark:border-emerald-800/40',
          Referral: 'bg-[#EFF6FF] dark:bg-sky-950/40 text-[#3B82F6] dark:text-sky-400 border-[#DBEAFE] dark:border-sky-800/40',
          Ads: 'bg-[#FFF7ED] dark:bg-orange-950/40 text-[#F97316] dark:text-orange-400 border-[#FFE8CC] dark:border-orange-800/40',
          Others: 'bg-[#FFF1F4] dark:bg-rose-950/40 text-rose-800 dark:text-rose-400 border-[#FFE0E6] dark:border-rose-800/40',
        };
        const badgeClass = sourceStyles[source] || 'bg-slate-50 dark:bg-[#171B36] text-[#73788D] dark:text-[#9DA3BF] border-[#EBEDF5] dark:border-[#23284B]';
        return (
          <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border', badgeClass)}>
            {source}
          </span>
        );
      },
    },
    {
      header: 'Status',
      cell: (lead) => (
        <LeadStatusDropdown
          status={lead.status}
          onChange={(newStatus) => updateLead(lead.id, { status: newStatus })}
        />
      ),
    },
    {
      header: 'Date',
      cell: (lead) => (
        <span className="text-xs text-crm-slate dark:text-[#9DA3BF]">{lead.date}</span>
      ),
    },
    {
      header: '',
      headerClassName: 'w-10 text-right',
      cell: (lead) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedLead(lead);
          }}
          className="p-1 rounded-md text-crm-slate dark:text-[#9DA3BF] hover:text-crm-navy dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#171B36] transition-colors"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <AppShell title="My Leads" isStaffMode={true}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">My Leads</h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            Prospects assigned directly to {currentUser.name}
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Lead</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="mb-6">
        <FilterTabs
          variant="cards"
          activeKey={activeStatusTab}
          onChange={setActiveStatusTab}
          options={[
            {
              key: 'ALL',
              label: 'All My Leads',
              count: tabCounts.ALL,
              icon: <Users className="w-4 h-4 text-[#743CF5] dark:text-[#B47EFF]" />,
            },
            {
              key: 'Contacted',
              label: 'Contacted',
              count: tabCounts.Contacted,
              icon: <PhoneCall className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
            },
            {
              key: 'Interested',
              label: 'Interested',
              count: tabCounts.Interested,
              icon: <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
            },
            {
              key: 'Follow Up',
              label: 'Follow Up',
              count: tabCounts.FollowUp,
              icon: <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
            },
            {
              key: 'Not Interested',
              label: 'Not Interested',
              count: tabCounts.NotInterested,
              icon: <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
            },
            {
              key: 'Success',
              label: 'Success',
              count: tabCounts.Success,
              icon: <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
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
            placeholder="Search my leads..."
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
        data={paginatedLeads}
        columns={columns}
        keyExtractor={(item) => item.id}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        emptyMessage="No assigned leads found"
        renderMobileCard={(lead) => (
          <div
            onClick={() => setSelectedLead(lead)}
            className="space-y-2.5 cursor-pointer"
          >
            {/* Row 1: Avatar, Name, Company, Status */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={clsx(
                    'w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs',
                    lead.avatarBg
                  )}
                >
                  {lead.initials}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-xs text-crm-navy dark:text-[#F3F4F8] truncate hover:text-[#743CF5] dark:hover:text-[#B47EFF] transition-colors">
                    {lead.name}
                  </div>
                  <div className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] flex items-center gap-1 mt-0.5 truncate">
                    <Building className="w-3 h-3 text-[#73788D]/70 dark:text-[#9DA3BF]/70 shrink-0" />
                    <span className="truncate">{lead.company}</span>
                  </div>
                </div>
              </div>

              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                <LeadStatusDropdown
                  status={lead.status}
                  onChange={(newStatus) => updateLead(lead.id, { status: newStatus })}
                  align="right"
                />
              </div>
            </div>

            {/* Row 2: Phone call, Value, Date */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-[#23284B] text-[11px]">
              {lead.phone ? (
                <a
                  href={`tel:${lead.phone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFFBF9] dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border border-[#D0F4EE] dark:border-teal-800/40 font-medium active:scale-95 transition-transform"
                >
                  <Phone className="w-3 h-3 text-teal-700 dark:text-teal-400" />
                  <span>{lead.phone}</span>
                </a>
              ) : (
                <span className="text-[#8E92BC] dark:text-[#9DA3BF] italic">No phone</span>
              )}

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xs text-[#17182D] dark:text-[#F3F4F8]">
                  ₹{(lead.value || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-[#8E92BC] dark:text-[#9DA3BF]">
                  {lead.date}
                </span>
              </div>
            </div>

            {/* Row 3: Notes count & Action */}
            <div className="flex items-center justify-between text-[11px] text-[#73788D] dark:text-[#9DA3BF]">
              <span className="flex items-center gap-1 text-[11px]">
                <MessageSquare className="w-3 h-3 text-[#743CF5] dark:text-[#B47EFF]" />
                <span>{lead.notes?.length || 0} notes</span>
              </span>

              <span className="text-[#743CF5] dark:text-[#B47EFF] font-semibold text-[11px]">
                Open details →
              </span>
            </div>
          </div>
        )}
      />

      {/* Add Lead Modal */}
      <FormDialog
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Lead (Assigned to You)"
        subtitle="This lead will be saved directly into your personal workspace"
      >
        <form onSubmit={handleCreateLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Contact Name *</label>
              <input
                type="text"
                required
                value={leadForm.name}
                onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Company *</label>
              <input
                type="text"
                required
                value={leadForm.company}
                onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                placeholder="e.g. Zenith Tech"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Phone Number</label>
              <input
                type="tel"
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Email Address</label>
              <input
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                placeholder="rahul@zenith.com"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Value (₹)</label>
              <input
                type="number"
                min={0}
                max={100000000}
                value={leadForm.value}
                onChange={(e) => setLeadForm({ ...leadForm, value: e.target.value })}
                placeholder="0"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Status</label>
              <select
                value={leadForm.status}
                onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value as LeadStatus })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Interested">Interested</option>
                <option value="Follow Up">Follow Up</option>
                <option value="Not Interested">Not Interested</option>
                <option value="Success">Success</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Source</label>
              <select
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              >
                <option value="">Select source...</option>
                <option value="Website">Website</option>
                <option value="Social">Social</option>
                <option value="Referral">Referral</option>
                <option value="Ads">Ads</option>
                <option value="Others">Others</option>
              </select>
            </div>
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
              Save Lead
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Lead Detail View Modal */}
      {activeSelectedLead && (
        <FormDialog
          isOpen={!!activeSelectedLead}
          onClose={() => setSelectedLead(null)}
          title={activeSelectedLead.name}
          subtitle={`${activeSelectedLead.company} • Added on ${activeSelectedLead.date}`}
          maxWidth="lg"
        >
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3 p-3 bg-slate-50 dark:bg-[#171B36] rounded-xl border border-crm-border dark:border-[#23284B] text-xs">
              <div className="flex items-center gap-1.5 text-crm-slate dark:text-[#9DA3BF]">
                <LeadStatusDropdown
                  status={activeSelectedLead.status}
                  onChange={(newStatus) => {
                    updateLead(activeSelectedLead.id, { status: newStatus });
                  }}
                />
              </div>
              <div className="flex items-center gap-1 text-crm-navy dark:text-[#F3F4F8] font-medium">
                <Mail className="w-3.5 h-3.5 text-crm-slate dark:text-[#9DA3BF]" />
                {activeSelectedLead.email ? (
                  <a href={`mailto:${activeSelectedLead.email}`} className="hover:underline">{activeSelectedLead.email}</a>
                ) : (
                  <span className="text-crm-slate">—</span>
                )}
              </div>
              <div className="flex items-center gap-1 text-crm-navy dark:text-[#F3F4F8] font-medium">
                <Phone className="w-3.5 h-3.5 text-crm-slate dark:text-[#9DA3BF]" />
                <span>{activeSelectedLead.phone || '—'}</span>
              </div>
            </div>

            {/* Editable Deal Value */}
            <div className="flex items-center justify-between p-3 border border-crm-border dark:border-[#23284B] rounded-xl text-xs">
              <span className="font-semibold text-crm-navy dark:text-[#F3F4F8]">Deal Value (₹):</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100000000}
                  value={editingLeadValue !== '' ? editingLeadValue : String(activeSelectedLead.value ?? 0)}
                  onChange={(e) => setEditingLeadValue(e.target.value)}
                  className="w-32 px-2.5 py-1.5 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const raw = editingLeadValue !== '' ? editingLeadValue : String(activeSelectedLead.value ?? 0);
                    const num = raw === '' ? 0 : Number(raw);
                    if (!Number.isNaN(num) && num >= 0) {
                      updateLead(activeSelectedLead.id, { value: num });
                    }
                  }}
                  className="px-3 py-1.5 bg-crm-primary hover:bg-crm-primaryHover text-white font-semibold rounded-lg"
                >
                  Save Value
                </button>
              </div>
            </div>

            {/* Change Stage */}
            <div className="flex items-center justify-between p-3 border border-crm-border dark:border-[#23284B] rounded-xl">
              <span className="text-xs font-semibold text-crm-navy dark:text-[#F3F4F8]">Change Stage:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['New', 'Contacted', 'Interested', 'Follow Up', 'Not Interested', 'Success'] as LeadStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      updateLead(activeSelectedLead.id, { status: st });
                    }}
                    className={clsx(
                      'px-2.5 py-1 text-xs rounded-md font-medium border transition-all',
                      activeSelectedLead.status === st
                        ? 'bg-crm-primary text-white border-crm-primary'
                        : 'bg-white dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF] border-crm-border dark:border-[#23284B] hover:bg-slate-50 dark:hover:bg-[#23284B]'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes Section */}
            <div>
              <h4 className="text-xs font-bold text-crm-navy dark:text-[#F3F4F8] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-crm-primary dark:text-[#B47EFF]" />
                Lead Progress Notes ({activeSelectedLead.notes.length})
              </h4>

              <form onSubmit={handleAddNote} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Record note from conversation..."
                  className="flex-1 px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-crm-primary text-white text-xs font-semibold rounded-lg hover:bg-crm-primaryHover flex items-center gap-1"
                >
                  <Send className="w-3 h-3" />
                  <span>Post</span>
                </button>
              </form>

              <div className="space-y-2 max-h-40 overflow-y-auto">
                {activeSelectedLead.notes.length === 0 ? (
                  <p className="text-xs text-crm-slate dark:text-[#9DA3BF] italic">No notes recorded yet.</p>
                ) : (
                  activeSelectedLead.notes.map((note) => (
                    <div key={note.id} className="p-2.5 bg-slate-50 dark:bg-[#171B36] rounded-lg text-xs border border-slate-100 dark:border-[#23284B]">
                      <div className="flex items-center justify-between text-[11px] text-crm-slate dark:text-[#9DA3BF] mb-1">
                        <span className="font-semibold text-crm-navy dark:text-[#F3F4F8]">{note.author}</span>
                        <span>{note.date}</span>
                      </div>
                      <p className="text-crm-navy dark:text-[#F3F4F8]">{note.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Follow-ups Section */}
            <div>
              <h4 className="text-xs font-bold text-crm-navy dark:text-[#F3F4F8] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Follow-ups ({activeSelectedLead.followUps.length})
              </h4>

              <form onSubmit={handleAddFollowUp} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newFollowUpTitle}
                  onChange={(e) => setNewFollowUpTitle(e.target.value)}
                  placeholder="Task title..."
                  className="flex-1 px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
                <input
                  type="date"
                  value={newFollowUpDate}
                  onChange={(e) => setNewFollowUpDate(e.target.value)}
                  className="w-36 px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-slate-800 dark:bg-slate-700 text-white text-xs font-semibold rounded-lg hover:bg-slate-900"
                >
                  Add
                </button>
              </form>

              <div className="space-y-2 max-h-40 overflow-y-auto">
                {activeSelectedLead.followUps.map((fu) => (
                  <div
                    key={fu.id}
                    className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-[#171B36] rounded-lg text-xs border border-slate-100 dark:border-[#23284B]"
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fu.completed}
                        onChange={() => {
                          toggleLeadFollowUp(activeSelectedLead.id, fu.id);
                        }}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-crm-primary"
                      />
                      <span className={clsx(fu.completed ? 'line-through text-crm-slate dark:text-[#9DA3BF]' : 'text-crm-navy dark:text-[#F3F4F8]')}>
                        {fu.title}
                      </span>
                    </label>
                    <span className="text-[11px] text-crm-slate dark:text-[#9DA3BF] font-medium">{fu.dueDate}</span>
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

export default function StaffLeadsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#73788D]">Loading leads...</div>}>
      <StaffLeadsContent />
    </Suspense>
  );
}
