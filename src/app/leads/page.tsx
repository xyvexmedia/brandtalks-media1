"use client";

import React, { useState, useMemo } from 'react';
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
  Calendar,
  Building,
  Mail,
  Phone,
  MessageSquare,
  Clock,
  Send,
  XCircle,
  UserCheck,
  ArrowUpDown,
  TrendingUp,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { clsx } from 'clsx';

export default function LeadsPage() {
  const {
    currentUser,
    leads,
    staffList,
    addLead,
    updateLead,
    deleteLead,
    addLeadNote,
    addLeadFollowUp,
    toggleLeadFollowUp,
  } = useCrm();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatusTab, setActiveStatusTab] = useState('ALL');
  const [selectedStaff, setSelectedStaff] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<
    'DATE_DESC' | 'DATE_ASC' | 'STAFF_ASC' | 'STAFF_DESC' | 'NAME_ASC' | 'VALUE_DESC' | 'VALUE_ASC'
  >('DATE_DESC');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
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

  // Add Lead form state
  const [leadForm, setLeadForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    status: 'New' as LeadStatus,
    assignedStaffId: staffList[0]?.id || '',
    value: '',
    source: '',
  });

  // Calculate selected staff object and metrics
  const selectedStaffObj = useMemo(() => {
    if (selectedStaff === 'ALL') return null;
    return staffList.find((s) => s.id === selectedStaff) || null;
  }, [staffList, selectedStaff]);

  const selectedStaffStats = useMemo(() => {
    if (!selectedStaffObj) return null;
    const staffLeads = leads.filter((l) => l.assignedStaffId === selectedStaffObj.id);
    const totalVal = staffLeads.reduce((acc, l) => acc + (l.value || 0), 0);
    const wonCount = staffLeads.filter((l) => l.status === 'Success').length;
    const followUpCount = staffLeads.filter((l) => l.status === 'Follow Up').length;
    const contactedCount = staffLeads.filter((l) => l.status === 'Contacted').length;
    const newCount = staffLeads.filter((l) => l.status === 'New').length;
    const notInterestedCount = staffLeads.filter((l) => l.status === 'Not Interested').length;
    const winRate = staffLeads.length > 0 ? Math.round((wonCount / staffLeads.length) * 100) : 0;

    return {
      totalLeads: staffLeads.length,
      totalVal,
      wonCount,
      followUpCount,
      contactedCount,
      newCount,
      notInterestedCount,
      winRate,
    };
  }, [leads, selectedStaffObj]);

  // Calculate tab counts
  const tabCounts = useMemo(() => {
    return {
      ALL: leads.length,
      Contacted: leads.filter((l) => l.status === 'Contacted').length,
      Interested: leads.filter((l) => l.status === 'Interested').length,
      FollowUp: leads.filter((l) => l.status === 'Follow Up').length,
      NotInterested: leads.filter((l) => l.status === 'Not Interested').length,
      Success: leads.filter((l) => l.status === 'Success').length,
    };
  }, [leads]);

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate } = useDateRangeFilter('all');

  // Filtered & Sorted leads
  const filteredLeads = useMemo(() => {
    let result = leads.filter((lead) => {
      const matchesSearch =
        lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTab =
        activeStatusTab === 'ALL' || lead.status === activeStatusTab;

      const matchesStaff =
        selectedStaff === 'ALL' || lead.assignedStaffId === selectedStaff;

      return matchesSearch && matchesTab && matchesStaff && matchesDate(lead.date);
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'DATE_DESC':
          return new Date(b.date).getTime() - new Date(a.date).getTime();
        case 'DATE_ASC':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'STAFF_ASC': {
          const sA = staffList.find((s) => s.id === a.assignedStaffId)?.name || '';
          const sB = staffList.find((s) => s.id === b.assignedStaffId)?.name || '';
          return sA.localeCompare(sB);
        }
        case 'STAFF_DESC': {
          const sA = staffList.find((s) => s.id === a.assignedStaffId)?.name || '';
          const sB = staffList.find((s) => s.id === b.assignedStaffId)?.name || '';
          return sB.localeCompare(sA);
        }
        case 'NAME_ASC':
          return a.name.localeCompare(b.name);
        case 'VALUE_DESC':
          return (b.value || 0) - (a.value || 0);
        case 'VALUE_ASC':
          return (a.value || 0) - (b.value || 0);
        default:
          return 0;
      }
    });

    return result;
  }, [leads, searchQuery, activeStatusTab, selectedStaff, sortBy, staffList, dateFilter]);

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
      assignedStaffId: leadForm.assignedStaffId || staffList[0]?.id || currentUser.id,
      value: leadForm.value === '' ? 0 : Number(leadForm.value),
    });
    setIsAddModalOpen(false);
    setLeadForm({
      name: '',
      company: '',
      email: '',
      phone: '',
      status: 'New',
      assignedStaffId: staffList[0]?.id || '',
      value: '',
      source: '',
    });
  };

  const handleConfirmDeleteLead = async () => {
    if (!leadToDelete) return;
    const id = leadToDelete.id;
    setLeadToDelete(null);
    if (selectedLead?.id === id) setSelectedLead(null);
    await deleteLead(id);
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
            <div className="font-semibold text-crm-navy dark:text-[#F3F4F8] hover:text-crm-primary dark:hover:text-[#B47EFF] transition-colors">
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
          className="text-crm-navy dark:text-[#E2E8F0] font-medium flex items-center gap-1.5 hover:text-crm-primary dark:hover:text-[#B47EFF] transition-colors text-xs"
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
          Website: 'bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] border-[#EDE5FF] dark:border-[#743CF5]/30',
          Social: 'bg-[#EFFBF5] dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-[#DCF6E8] dark:border-emerald-800/40',
          Referral: 'bg-[#EFF6FF] dark:bg-blue-950/40 text-[#3B82F6] dark:text-blue-300 border-[#DBEAFE] dark:border-blue-800/40',
          Ads: 'bg-[#FFF7ED] dark:bg-amber-950/40 text-[#F97316] dark:text-amber-300 border-[#FFE8CC] dark:border-amber-800/40',
          Others: 'bg-[#FFF1F4] dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-[#FFE0E6] dark:border-rose-800/40',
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
      header: 'Assigned Staff',
      cell: (lead) => {
        const staff = staffList.find((s) => s.id === lead.assignedStaffId);
        return (
          <div
            className="flex items-center gap-2 cursor-pointer group"
            onClick={(e) => {
              e.stopPropagation();
              if (staff) {
                setSelectedStaff(staff.id);
                setCurrentPage(1);
              }
            }}
            title={staff ? `Click to filter leads by ${staff.name}` : undefined}
          >
            {staff && (
              <div
                className={clsx(
                  'w-5 h-5 rounded-full flex items-center justify-center font-bold text-[9px] shrink-0',
                  staff.avatarBg
                )}
              >
                {staff.initials}
              </div>
            )}
            <span className="text-xs text-crm-slate dark:text-[#9DA3BF] group-hover:text-[#743CF5] dark:group-hover:text-[#B47EFF] group-hover:font-semibold transition-colors">
              {staff ? staff.name : 'Unassigned'}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Date',
      cell: (lead) => (
        <span className="text-xs text-crm-slate dark:text-[#9DA3BF]">{lead.date}</span>
      ),
    },
    {
      header: '',
      headerClassName: 'w-20 text-right',
      cell: (lead) => (
        <div className="inline-flex items-center justify-end gap-1">
          {currentUser.role === 'Admin' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLeadToDelete(lead);
              }}
              title="Delete lead"
              className="p-1.5 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedLead(lead);
              setEditingLeadValue(String(lead.value ?? 0));
            }}
            className="p-1 rounded-md text-crm-slate dark:text-[#9DA3BF] hover:text-crm-navy dark:hover:text-[#F3F4F8] hover:bg-slate-100 dark:hover:bg-[#1C2142] transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <AppShell title="Leads">
      {/* Top Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">Leads</h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            Manage, qualify and convert sales prospects
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* Status Summary Metric Tabs */}
      <div className="mb-6">
        <FilterTabs
          variant="cards"
          activeKey={activeStatusTab}
          onChange={setActiveStatusTab}
          options={[
            {
              key: 'ALL',
              label: 'All Leads',
              count: tabCounts.ALL,
              icon: <Users className="w-4 h-4 text-[#743CF5]" />,
            },
            {
              key: 'Contacted',
              label: 'Contacted',
              count: tabCounts.Contacted,
              icon: <PhoneCall className="w-4 h-4 text-amber-600" />,
            },
            {
              key: 'Interested',
              label: 'Interested',
              count: tabCounts.Interested,
              icon: <Sparkles className="w-4 h-4 text-emerald-600" />,
            },
            {
              key: 'Follow Up',
              label: 'Follow Up',
              count: tabCounts.FollowUp,
              icon: <Clock className="w-4 h-4 text-sky-600" />,
            },
            {
              key: 'Not Interested',
              label: 'Not Interested',
              count: tabCounts.NotInterested,
              icon: <XCircle className="w-4 h-4 text-rose-600" />,
            },
            {
              key: 'Success',
              label: 'Success',
              count: tabCounts.Success,
              icon: <CheckCircle className="w-4 h-4 text-emerald-600" />,
            },
          ]}
        />
      </div>

      {/* Search and Filter Row with Staff & Sorting Controls */}
      <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-4 sm:p-5 shadow-2xs mb-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Search Input */}
          <div className="w-full lg:max-w-xs">
            <SearchInput
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                setCurrentPage(1);
              }}
              placeholder="Search leads..."
            />
          </div>

          {/* Controls: Filter by Staff, Sort Leads */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
            {/* Filter by Staff Dropdown */}
            <div className="flex items-center gap-1.5 bg-[#F8F9FD] dark:bg-[#171B36] border border-[#EBEDF5] dark:border-[#23284B] rounded-xl px-3 py-2 text-xs shadow-2xs w-full sm:w-auto">
              <UserCheck className="w-3.5 h-3.5 text-[#743CF5] shrink-0" />
              <label htmlFor="leads-staff-filter" className="text-[#73788D] dark:text-[#9DA3BF] font-medium whitespace-nowrap">
                Staff:
              </label>
              <select
                id="leads-staff-filter"
                value={selectedStaff}
                onChange={(e) => {
                  setSelectedStaff(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent font-semibold text-[#17182D] dark:text-[#F3F4F8] focus:outline-none cursor-pointer pr-1 flex-1 sm:flex-none [&>option]:bg-white [&>option]:text-[#17182D] dark:[&>option]:bg-[#171B36] dark:[&>option]:text-[#F3F4F8]"
              >
                <option value="ALL">All Staff ({leads.length})</option>
                {staffList.map((st) => {
                  const staffLeadCount = leads.filter((l) => l.assignedStaffId === st.id).length;
                  return (
                    <option key={st.id} value={st.id}>
                      {st.name} ({staffLeadCount} leads)
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5 bg-[#F8F9FD] dark:bg-[#171B36] border border-[#EBEDF5] dark:border-[#23284B] rounded-xl px-3 py-2 text-xs shadow-2xs w-full sm:w-auto">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
              <label htmlFor="leads-sort-filter" className="text-[#73788D] dark:text-[#9DA3BF] font-medium whitespace-nowrap">
                Sort:
              </label>
              <select
                id="leads-sort-filter"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent font-semibold text-[#17182D] dark:text-[#F3F4F8] focus:outline-none cursor-pointer pr-1 flex-1 sm:flex-none [&>option]:bg-white [&>option]:text-[#17182D] dark:[&>option]:bg-[#171B36] dark:[&>option]:text-[#F3F4F8]"
              >
                <option value="STAFF_ASC">Staff Name (A - Z)</option>
                <option value="STAFF_DESC">Staff Name (Z - A)</option>
                <option value="DATE_DESC">Date (Newest First)</option>
                <option value="DATE_ASC">Date (Oldest First)</option>
                <option value="NAME_ASC">Lead Name (A - Z)</option>
                <option value="VALUE_DESC">Value (High to Low)</option>
                <option value="VALUE_ASC">Value (Low to High)</option>
              </select>
            </div>

            {/* Reset Filters Button */}
            {(selectedStaff !== 'ALL' || searchQuery !== '' || sortBy !== 'DATE_DESC' || activeStatusTab !== 'ALL') && (
              <button
                onClick={() => {
                  setSelectedStaff('ALL');
                  setSearchQuery('');
                  setSortBy('DATE_DESC');
                  setActiveStatusTab('ALL');
                  setCurrentPage(1);
                }}
                className="px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-white dark:bg-[#171B36] hover:bg-slate-100 dark:hover:bg-[#1C2142] text-xs font-semibold text-[#73788D] dark:text-[#9DA3BF] transition-colors active:scale-95"
                title="Reset all filters"
              >
                Reset
              </button>
            )}
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-[#EBEDF5] dark:border-[#23284B]">
          <DateRangeFilter
            value={dateFilter}
            onChange={(next) => {
              setDateFilter(next);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Staff Lead Details Card (Shown when filtered by staff) */}
      {selectedStaffObj && selectedStaffStats && (
        <div className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EDE5FF] dark:border-[#23284B] p-5 shadow-2xs mb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EBEDF5] dark:border-[#23284B]">
            <div className="flex items-center gap-3">
              <div className={clsx('w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm shadow-xs', selectedStaffObj.avatarBg)}>
                {selectedStaffObj.initials}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">{selectedStaffObj.name}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] border border-[#EDE5FF] dark:border-[#743CF5]/30">
                    {selectedStaffObj.role}
                  </span>
                </div>
                <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] flex items-center gap-1.5 mt-0.5">
                  <span>{selectedStaffObj.email}</span>
                  <span>•</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium">Assigned Leads Overview</span>
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setSelectedStaff('ALL');
                setCurrentPage(1);
              }}
              className="text-xs font-semibold text-[#743CF5] dark:text-[#B47EFF] hover:text-[#5B21B6] bg-[#F5F0FF] dark:bg-[#743CF5]/20 border border-[#EDE5FF] dark:border-[#743CF5]/30 px-3 py-1.5 rounded-xl hover:bg-[#E9DDFF] dark:hover:bg-[#743CF5]/30 transition-all self-start sm:self-auto"
            >
              Clear Staff Filter
            </button>
          </div>

          {/* Key Metrics for this Staff */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4">
            <div className="bg-[#F8F9FD] dark:bg-[#171B36] rounded-xl border border-[#EBEDF5] dark:border-[#23284B] p-3 text-center">
              <span className="text-[11px] font-medium text-[#73788D] dark:text-[#9DA3BF]">Total Leads</span>
              <div className="text-lg font-bold text-[#17182D] dark:text-[#F3F4F8] mt-0.5">{selectedStaffStats.totalLeads}</div>
            </div>
            <div className="bg-[#F8F9FD] dark:bg-[#171B36] rounded-xl border border-[#EBEDF5] dark:border-[#23284B] p-3 text-center">
              <span className="text-[11px] font-medium text-[#73788D] dark:text-[#9DA3BF]">Pipeline Value</span>
              <div className="text-lg font-bold text-[#743CF5] dark:text-[#B47EFF] mt-0.5">₹{selectedStaffStats.totalVal.toLocaleString('en-IN')}</div>
            </div>
            <div className="bg-[#EFFBF5] dark:bg-emerald-950/30 rounded-xl border border-[#DCF6E8] dark:border-emerald-800/40 p-3 text-center">
              <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">Converted (Won)</span>
              <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">{selectedStaffStats.wonCount}</div>
            </div>
            <div className="bg-[#EFF6FF] dark:bg-blue-950/30 rounded-xl border border-[#DBEAFE] dark:border-blue-800/40 p-3 text-center">
              <span className="text-[11px] font-medium text-blue-800 dark:text-blue-300">In Follow-Up</span>
              <div className="text-lg font-bold text-[#3B82F6] dark:text-blue-400 mt-0.5">{selectedStaffStats.followUpCount}</div>
            </div>
            <div className="bg-[#FFF7ED] dark:bg-amber-950/30 rounded-xl border border-[#FFE8CC] dark:border-amber-800/40 p-3 text-center">
              <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300">Contacted</span>
              <div className="text-lg font-bold text-[#F97316] dark:text-amber-400 mt-0.5">{selectedStaffStats.contactedCount}</div>
            </div>
            <div className="bg-[#F5F0FF] dark:bg-[#743CF5]/15 rounded-xl border border-[#EDE5FF] dark:border-[#743CF5]/30 p-3 text-center">
              <span className="text-[11px] font-medium text-[#743CF5] dark:text-[#C49BFF]">Win Rate</span>
              <div className="text-lg font-bold text-[#743CF5] dark:text-[#C49BFF] mt-0.5">{selectedStaffStats.winRate}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Leads Data Table with Dedicated Mobile Cards */}
      <DataTable
        data={paginatedLeads}
        columns={columns}
        keyExtractor={(item) => item.id}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        emptyMessage="No leads found"
        renderMobileCard={(lead) => {
          const staff = staffList.find((s) => s.id === lead.assignedStaffId);
          return (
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
                  <span className="text-[#8E92BC] dark:text-[#9DA3BF]/70 italic">No phone</span>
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

              {/* Row 3: Staff assignee and view details */}
              <div className="flex items-center justify-between text-[11px] text-[#73788D] dark:text-[#9DA3BF]">
                {staff ? (
                  <span className="inline-flex items-center gap-1">
                    <span>Staff:</span>
                    <span className="font-semibold text-[#17182D] dark:text-[#F3F4F8]">{staff.name}</span>
                  </span>
                ) : (
                  <span className="italic">Unassigned</span>
                )}

                <span className="text-[#743CF5] dark:text-[#B47EFF] font-semibold text-[11px] flex items-center gap-0.5">
                  Notes & Details →
                </span>
              </div>
            </div>
          );
        }}
      />

      {/* Add Lead Modal */}
      <FormDialog
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Lead"
        subtitle="Fill in prospect information to start tracking"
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
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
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
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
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
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Email Address</label>
              <input
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                placeholder="rahul@zenith.com"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Value (₹)</label>
              <input
                type="number"
                min={0}
                max={100000000}
                value={leadForm.value}
                onChange={(e) => setLeadForm({ ...leadForm, value: e.target.value })}
                placeholder="0"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Lead Source</label>
              <select
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20 bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Status</label>
              <select
                value={leadForm.status}
                onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value as LeadStatus })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20 bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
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
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Assignee</label>
              <select
                value={leadForm.assignedStaffId}
                onChange={(e) => setLeadForm({ ...leadForm, assignedStaffId: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg focus:outline-none focus:ring-2 focus:ring-crm-primary/20 bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              >
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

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
              className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg shadow-sm"
            >
              Save Lead
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Lead Detail Modal with Notes and Follow-ups */}
      {activeSelectedLead && (
        <FormDialog
          isOpen={!!activeSelectedLead}
          onClose={() => setSelectedLead(null)}
          title={activeSelectedLead.name}
          subtitle={`${activeSelectedLead.company} • Added on ${activeSelectedLead.date}`}
          maxWidth="lg"
        >
          <div className="space-y-6">
            {/* Quick Metadata Pill row */}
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
              <div className="ml-auto flex items-center gap-2 text-crm-slate dark:text-[#9DA3BF]">
                <span>Source: <span className="font-semibold text-crm-navy dark:text-[#F3F4F8]">{activeSelectedLead.source || '—'}</span></span>
                {currentUser.role === 'Admin' && (
                  <button
                    type="button"
                    onClick={() => setLeadToDelete(activeSelectedLead)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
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
                  value={editingLeadValue}
                  onChange={(e) => setEditingLeadValue(e.target.value)}
                  className="w-32 px-2.5 py-1.5 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const num = editingLeadValue === '' ? 0 : Number(editingLeadValue);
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

            {/* Quick Status Updater */}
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
                        : 'bg-white dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF] border-crm-border dark:border-[#23284B] hover:bg-slate-50 dark:hover:bg-[#1C2142]'
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-crm-navy dark:text-[#F3F4F8] uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-crm-primary dark:text-[#B47EFF]" />
                  Activity Notes ({activeSelectedLead.notes.length})
                </h4>
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="Add a progress note..."
                  className="flex-1 px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-crm-primary text-white text-xs font-semibold rounded-lg hover:bg-crm-primaryHover flex items-center gap-1"
                >
                  <Send className="w-3 h-3" />
                  <span>Post</span>
                </button>
              </form>

              {/* Notes list */}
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
                      <p className="text-crm-navy dark:text-[#D7DAE7]">{note.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Follow-ups Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-crm-navy dark:text-[#F3F4F8] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Scheduled Follow-ups ({activeSelectedLead.followUps.length})
                </h4>
              </div>

              {/* Add Follow-up Form */}
              <form onSubmit={handleAddFollowUp} className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newFollowUpTitle}
                  onChange={(e) => setNewFollowUpTitle(e.target.value)}
                  placeholder="Task title (e.g. Schedule demo call)"
                  className="flex-1 px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
                />
                <input
                  type="date"
                  value={newFollowUpDate}
                  onChange={(e) => setNewFollowUpDate(e.target.value)}
                  className="w-36 px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-slate-800 dark:bg-[#272E54] hover:bg-slate-900 dark:hover:bg-[#323A68] text-white text-xs font-semibold rounded-lg"
                >
                  Add
                </button>
              </form>

              {/* Follow-up Items */}
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {activeSelectedLead.followUps.length === 0 ? (
                  <p className="text-xs text-crm-slate dark:text-[#9DA3BF] italic">No pending follow-ups.</p>
                ) : (
                  activeSelectedLead.followUps.map((fu) => (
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
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-crm-primary focus:ring-crm-primary/20 bg-white dark:bg-[#12152B]"
                        />
                        <span className={clsx(fu.completed ? 'line-through text-crm-slate dark:text-[#9DA3BF]' : 'text-crm-navy dark:text-[#F3F4F8]')}>
                          {fu.title}
                        </span>
                      </label>
                      <span className="text-[11px] text-crm-slate dark:text-[#9DA3BF] font-medium">{fu.dueDate}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </FormDialog>
      )}

      {/* Delete Lead Confirmation Modal */}
      <FormDialog
        isOpen={!!leadToDelete}
        onClose={() => setLeadToDelete(null)}
        title="Confirm Delete Lead"
        subtitle="This action will permanently delete the lead and all its notes and follow-ups."
      >
        {leadToDelete && (
          <div className="space-y-4">
            <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                Are you sure you want to delete lead <strong className="font-bold">{leadToDelete.name}</strong> ({leadToDelete.company})?
              </div>
            </div>
            <div className="pt-2 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeadToDelete(null)}
                className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteLead}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
              >
                Delete Lead
              </button>
            </div>
          </div>
        )}
      </FormDialog>
    </AppShell>
  );
}
