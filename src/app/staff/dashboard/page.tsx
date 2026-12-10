"use client";

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LeadStatusDropdown } from '@/components/leads/LeadStatusDropdown';
import { PaymentStatusDropdown } from '@/components/payments/PaymentStatusDropdown';
import { FormDialog } from '@/components/ui/FormDialog';
import { StaffPerformanceChart } from '@/components/charts/StaffPerformanceChart';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';
import { useCrm } from '@/context/CrmContext';
import { financeSummary, formatDueDate, isOverdue, paymentsForClient } from '@/lib/finance';
import { OverdueBadge } from '@/components/ui/OverdueBadge';
import { Meeting } from '@/types/crm';
import {
  Users,
  Sparkles,
  Calendar,
  CheckCircle2,
  Clock,
  Receipt,
  ArrowRight,
  ShieldAlert,
  Video,
  Phone,
  ExternalLink,
  Plus,
  Building,
  Check,
  AlertTriangle,
  Briefcase,
  CalendarDays,
  CreditCard,
  Send,
} from 'lucide-react';
import { clsx } from 'clsx';

export default function StaffDashboardPage() {
  const {
    currentUser,
    leads,
    clients,
    tasks,
    meetings,
    projects,
    payments,
    updateLead,
    updateTask,
    toggleLeadFollowUp,
    addMeeting,
    updateMeeting,
    updatePayment,
    showBackendNotice,
  } = useCrm();

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate, periodLabel } = useDateRangeFilter('all');

  // Filter records strictly by the currently logged-in staff member
  const staffId = currentUser.id || 'staff-2';

  // 1. Leads assigned to current staff member
  const myLeads = useMemo(() => {
    return leads.filter((l) => l.assignedStaffId === staffId && matchesDate(l.date));
  }, [leads, staffId, dateFilter]);

  // 2. Active Leads with status "Interested"
  const activeLeads = useMemo(() => {
    return myLeads.filter((l) => l.status === 'Interested');
  }, [myLeads]);

  // 3. Meetings scheduled for this staff member
  const myMeetings = useMemo(() => {
    return meetings.filter((m) => m.assignedStaffId === staffId && matchesDate(m.date));
  }, [meetings, staffId, dateFilter]);

  const scheduledMeetings = useMemo(() => {
    return myMeetings.filter((m) => m.status === 'Scheduled');
  }, [myMeetings]);

  // 4. Closed Projects successfully closed by this staff member
  const myProjects = useMemo(() => {
    return projects.filter((p) => p.assignedStaffId === staffId && matchesDate(p.startDate));
  }, [projects, staffId, dateFilter]);

  const closedProjects = useMemo(() => {
    return myProjects.filter((p) => p.status === 'Closed');
  }, [myProjects]);

  // 5. Pending Follow-ups: incomplete lead follow-ups + pending assigned tasks
  const myLeadFollowUps = useMemo(() => {
    return myLeads.flatMap((l) =>
      (l.followUps || [])
        .filter((f) => !f.completed)
        .map((f) => ({
          id: f.id,
          leadId: l.id,
          title: f.title,
          dueDate: f.dueDate,
          relatedName: l.company || l.name,
          relatedType: 'Lead' as const,
          isLeadFollowUp: true as const,
          priority: 'High' as const,
        }))
    );
  }, [myLeads]);

  const myTasks = useMemo(() => {
    return tasks.filter((t) => t.assignedStaffId === staffId);
  }, [tasks, staffId]);

  const myPendingTasks = useMemo(() => {
    return myTasks
      .filter((t) => t.status !== 'Completed')
      .map((t) => ({
        id: t.id,
        leadId: '',
        title: t.title,
        dueDate: t.dueDate,
        relatedName: t.relatedTo?.name || 'Assigned Account',
        relatedType: t.relatedTo?.type || 'Client',
        isLeadFollowUp: false as const,
        priority: t.priority,
      }));
  }, [myTasks]);

  const allPendingFollowUps = useMemo(() => {
    return [...myLeadFollowUps, ...myPendingTasks];
  }, [myLeadFollowUps, myPendingTasks]);

  // 6. Pending Payments: payments assigned to staff not yet received in full
  // Invoices assigned to this staff member or raised for any of their clients
  const myClients = useMemo(() => clients.filter((c) => c.assignedStaffId === staffId), [clients, staffId]);
  const myPayments = useMemo(() => {
    const ids = new Set(myClients.flatMap((c) => paymentsForClient(c, payments).map((p) => p.id)));
    return payments.filter((p) => p.assignedStaffId === staffId || ids.has(p.id));
  }, [payments, myClients, staffId]);

  const pendingPayments = useMemo(() => {
    return myPayments.filter(
      (p) => p.status === 'Pending' || p.status === 'Overdue'
    );
  }, [myPayments]);

  const totalPendingAmount = useMemo(() => {
    return financeSummary(myClients, myPayments).pending;
  }, [myClients, myPayments]);

  // Schedule Meeting Modal State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    clientOrLeadName: '',
    date: 'Oct 21, 2026',
    time: '02:00 PM - 02:45 PM',
    duration: '45 mins',
    type: 'Video Call' as Meeting['type'],
    meetingLink: 'https://meet.google.com/new',
  });

  const handleScheduleMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingForm.title || !meetingForm.clientOrLeadName) return;

    addMeeting({
      title: meetingForm.title,
      clientOrLeadName: meetingForm.clientOrLeadName,
      relatedType: 'Lead',
      relatedId: `rel-${Date.now()}`,
      assignedStaffId: staffId,
      date: meetingForm.date,
      time: meetingForm.time,
      duration: meetingForm.duration,
      type: meetingForm.type,
      meetingLink: meetingForm.meetingLink,
      status: 'Scheduled',
    });

    setIsScheduleModalOpen(false);
    setMeetingForm({
      title: '',
      clientOrLeadName: '',
      date: 'Oct 21, 2026',
      time: '02:00 PM - 02:45 PM',
      duration: '45 mins',
      type: 'Video Call',
      meetingLink: 'https://meet.google.com/new',
    });
  };

  return (
    <AppShell title="My Dashboard" isStaffMode={true}>
      {/* Header & Persona Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#17182D] tracking-tight">
              Hello, {currentUser.name} <span className="text-xl sm:text-2xl inline-block -translate-y-0.5 select-none">👋</span>
            </h1>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFFBF5] text-emerald-800 border border-[#DCF6E8]">
              Staff Portal
            </span>
          </div>
          <p className="text-xs text-[#525866] dark:text-[#9DA3BF] mt-0.5">
            {periodLabel} · Your personal workspace, scheduled activities, and assigned pipeline
          </p>
        </div>

        <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
      </div>

      {/* Staff Role Access Notice - Compact */}
      <div className="mb-4 px-3.5 py-2 rounded-xl border border-[#EBEDF5] bg-white text-xs text-[#525866] flex items-center gap-2.5 shadow-2xs">
        <ShieldAlert className="w-4 h-4 text-[#743CF5] shrink-0" />
        <p className="leading-snug">
          Your dashboard shows activity for your assigned accounts. Company finances are available in the Admin workspace.
        </p>
      </div>

      {/* 1. Dashboard Summary Cards: Responsive Grid (Desktop 3/row, Mobile 2/row) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 mb-6">
        {/* Card 1: Total Leads */}
        <StatCard
          label="Total Leads"
          value={myLeads.length}
          subtext="Assigned to your pipeline"
          icon={Users}
          cardBgColor="bg-[#F5F0FF] dark:bg-[#743CF5]/15"
          cardBorderColor="border-[#EDE5FF] dark:border-[#743CF5]/30"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#743CF5] dark:text-[#C49BFF]"
          href="/staff/leads"
        />

        {/* Card 2: Active Leads */}
        <StatCard
          label="Active Leads"
          value={activeLeads.length}
          subtext="Prospects marked Interested"
          icon={Sparkles}
          cardBgColor="bg-[#EFFBF5] dark:bg-emerald-950/30"
          cardBorderColor="border-[#DCF6E8] dark:border-emerald-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#10B981] dark:text-emerald-400"
          href="/staff/leads?status=Interested"
        />

        {/* Card 3: Scheduled Meetings */}
        <StatCard
          label="Scheduled Meetings"
          value={scheduledMeetings.length}
          subtext="Upcoming client calls & demos"
          icon={Calendar}
          cardBgColor="bg-[#EFF6FF] dark:bg-blue-950/30"
          cardBorderColor="border-[#DBEAFE] dark:border-blue-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#3B82F6] dark:text-blue-400"
          href="#upcoming-meetings"
        />

        {/* Card 4: Closed Projects */}
        <StatCard
          label="Closed Projects"
          value={closedProjects.length}
          subtext="Deals successfully closed"
          icon={CheckCircle2}
          cardBgColor="bg-[#FAF5FF] dark:bg-purple-950/30"
          cardBorderColor="border-[#F3E8FF] dark:border-purple-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#8B5CF6] dark:text-[#C49BFF]"
          href="#recently-closed-projects"
        />

        {/* Card 5: Pending Follow-ups */}
        <StatCard
          label="Pending Follow-ups"
          value={allPendingFollowUps.length}
          subtext="Reminders needing your action"
          icon={Clock}
          cardBgColor="bg-[#FFF7ED] dark:bg-amber-950/30"
          cardBorderColor="border-[#FFE8CC] dark:border-amber-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#F97316] dark:text-amber-400"
          href="#priority-follow-ups"
        />

        {/* Card 6: Pending Payments */}
        <StatCard
          label="Pending Payments"
          value={pendingPayments.length}
          subtext={`₹${totalPendingAmount.toLocaleString('en-IN')} awaiting clearance`}
          icon={Receipt}
          cardBgColor="bg-[#FFF1F2] dark:bg-rose-950/30"
          cardBorderColor="border-[#FFE4E6] dark:border-rose-800/40"
          iconBgColor="bg-white/80 dark:bg-[#171B36]"
          iconColor="text-[#E11D48] dark:text-rose-400"
          href="#pending-payments"
        />
      </div>

      {/* Employee Performance Graph */}
      <StaffPerformanceChart
        staffName={currentUser.name}
        totalLeads={myLeads.length}
        closedProjects={closedProjects.length}
        scheduledMeetings={scheduledMeetings.length}
      />

      {/* Row 1: Upcoming Meetings & Priority Follow-ups */}
      {/* Row 1: Upcoming Meetings & Priority Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Section 1: Upcoming Meetings */}
        <div
          id="upcoming-meetings"
          className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-5 sm:p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EBEDF5] dark:border-[#23284B]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/40 text-[#3B82F6] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">Upcoming Meetings</h3>
                    <span className="text-[11px] font-bold px-2 py-0.2 rounded-full bg-[#EFF6FF] dark:bg-blue-950/40 text-[#3B82F6] dark:text-blue-400">
                      {scheduledMeetings.length}
                    </span>
                  </div>
                  <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    Client demos and calls scheduled with you
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsScheduleModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 hover:bg-[#ECE3FF] dark:hover:bg-[#743CF5]/30 text-[#743CF5] dark:text-[#C49BFF] text-xs font-semibold border border-[#EDE5FF] dark:border-[#743CF5]/30 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule</span>
              </button>
            </div>

            <div className="space-y-3">
              {scheduledMeetings.map((meeting) => (
                <div
                  key={meeting.id}
                  className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] hover:bg-slate-50 dark:hover:bg-[#1C2142] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#12152B] border border-[#EBEDF5] dark:border-[#23284B] flex flex-col items-center justify-center shrink-0 text-center shadow-2xs">
                      <span className="text-[10px] font-bold text-[#743CF5] dark:text-[#C49BFF] uppercase leading-none">
                        {meeting.date.split(',')[0].slice(0, 3)}
                      </span>
                      <span className="text-xs font-extrabold text-[#17182D] dark:text-[#F3F4F8] leading-none mt-0.5">
                        {meeting.date.match(/\d+/)?.[0] || '20'}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h4 className="font-semibold text-[#17182D] dark:text-[#F3F4F8] truncate">
                        {meeting.title}
                      </h4>
                      <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-[#17182D] dark:text-[#F3F4F8]">
                          {meeting.clientOrLeadName}
                        </span>
                        <span>•</span>
                        <span>{meeting.time}</span>
                        <span>({meeting.duration})</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#12152B] border border-[#EBEDF5] dark:border-[#23284B] text-[11px] font-medium text-[#73788D] dark:text-[#9DA3BF]">
                      {meeting.type === 'Video Call' ? (
                        <Video className="w-3 h-3 text-[#3B82F6] dark:text-blue-400" />
                      ) : (
                        <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span>{meeting.type}</span>
                    </span>

                    {meeting.meetingLink && (
                      <a
                        href={meeting.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#743CF5] hover:bg-[#632ee0] text-white text-[11px] font-semibold transition-colors shadow-2xs"
                      >
                        <span>Join</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    <button
                      onClick={() => updateMeeting(meeting.id, { status: 'Completed' })}
                      title="Mark as completed"
                      className="p-1 rounded-lg border border-[#EBEDF5] dark:border-[#23284B] bg-white dark:bg-[#12152B] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 text-[#73788D] dark:text-[#9DA3BF] transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {scheduledMeetings.length === 0 && (
                <div className="p-8 text-center rounded-xl border border-dashed border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
                  <Calendar className="w-8 h-8 text-[#CBD5E1] dark:text-[#9DA3BF]/40 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8]">No meetings scheduled</p>
                  <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    Click &quot;Schedule&quot; above to arrange a call with your prospect
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Priority Follow-ups */}
        <div
          id="priority-follow-ups"
          className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-5 sm:p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EBEDF5] dark:border-[#23284B]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] dark:bg-amber-950/40 text-[#F97316] dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">Priority Follow-ups</h3>
                    <span className="text-[11px] font-bold px-2 py-0.2 rounded-full bg-[#FFF7ED] dark:bg-amber-950/40 text-[#F97316] dark:text-amber-400">
                      {allPendingFollowUps.length}
                    </span>
                  </div>
                  <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    Action items requiring timely response
                  </p>
                </div>
              </div>

              <Link
                href="/staff/tasks?status=Pending"
                className="text-xs font-semibold text-[#743CF5] dark:text-[#B47EFF] hover:underline flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-3">
              {allPendingFollowUps.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] hover:bg-slate-50 dark:hover:bg-[#1C2142] transition-colors flex items-start justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      aria-label={`Mark "${item.title}" complete`}
                      onChange={() => {
                        if (item.isLeadFollowUp) {
                          toggleLeadFollowUp(item.leadId, item.id);
                        } else {
                          updateTask(item.id, { status: 'Completed' });
                        }
                      }}
                      className="mt-0.5 w-4 h-4 rounded border-[#CBD5E1] dark:border-slate-600 text-[#743CF5] focus:ring-[#743CF5] cursor-pointer bg-white dark:bg-[#12152B]"
                    />

                    <div className="min-w-0">
                      <h4 className="font-semibold text-[#17182D] dark:text-[#F3F4F8] leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Building className="w-3 h-3 text-[#73788D] dark:text-[#9DA3BF]" />
                          <span className="font-medium text-[#17182D] dark:text-[#F3F4F8]">{item.relatedName}</span>
                        </span>
                        <span>•</span>
                        <span className="font-medium text-amber-700 dark:text-amber-400">Due {formatDueDate(item.dueDate)}</span>
                        <OverdueBadge dueDate={item.dueDate} done={false} />
                      </p>
                    </div>
                  </div>

                  <StatusBadge status={item.priority || 'High'} />
                </div>
              ))}

              {allPendingFollowUps.length === 0 && (
                <div className="p-8 text-center rounded-xl border border-dashed border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8]">All follow-ups complete!</p>
                  <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    No pending tasks or lead reminders on your schedule
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Recently Updated Leads & Recently Closed Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Section 3: Recently Updated Leads */}
        <div
          id="recently-updated-leads"
          className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-5 sm:p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EBEDF5] dark:border-[#23284B]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">Recently Updated Leads</h3>
                    <span className="text-[11px] font-bold px-2 py-0.2 rounded-full bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF]">
                      {myLeads.length}
                    </span>
                  </div>
                  <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    Assigned prospects requiring pipeline movement
                  </p>
                </div>
              </div>

              <Link
                href="/staff/leads"
                className="text-xs font-semibold text-[#743CF5] dark:text-[#B47EFF] hover:underline flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-3">
              {myLeads.slice(0, 4).map((lead) => (
                <div
                  key={lead.id}
                  className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] hover:bg-slate-50 dark:hover:bg-[#1C2142] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${lead.avatarBg}`}
                    >
                      {lead.initials}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-[#17182D] dark:text-[#F3F4F8] truncate">{lead.name}</h4>
                      <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] truncate">
                        {lead.company} • ₹{(lead.value || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    <span className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] hidden sm:inline">
                      {lead.date}
                    </span>
                    <LeadStatusDropdown
                      status={lead.status}
                      onChange={(newStatus) => updateLead(lead.id, { status: newStatus })}
                    />
                  </div>
                </div>
              ))}

              {myLeads.length === 0 && (
                <div className="p-8 text-center rounded-xl border border-dashed border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
                  <Users className="w-8 h-8 text-[#CBD5E1] dark:text-[#9DA3BF]/40 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8]">No leads assigned yet</p>
                  <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    Newly assigned leads from the admin will appear here
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 4: Recently Closed Projects */}
        <div
          id="recently-closed-projects"
          className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-5 sm:p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EBEDF5] dark:border-[#23284B]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FAF5FF] dark:bg-purple-950/40 text-[#8B5CF6] dark:text-[#C49BFF] flex items-center justify-center shrink-0">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">Recently Closed Projects</h3>
                    <span className="text-[11px] font-bold px-2 py-0.2 rounded-full bg-[#FAF5FF] dark:bg-purple-950/40 text-[#8B5CF6] dark:text-[#C49BFF]">
                      {closedProjects.length}
                    </span>
                  </div>
                  <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    Client deals successfully won and delivered
                  </p>
                </div>
              </div>

              <Link
                href="/staff/clients"
                className="text-xs font-semibold text-[#743CF5] dark:text-[#B47EFF] hover:underline flex items-center gap-1"
              >
                <span>View clients</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-3">
              {closedProjects.slice(0, 4).map((project) => (
                <div
                  key={project.id}
                  className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] hover:bg-slate-50 dark:hover:bg-[#1C2142] transition-colors flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-[#17182D] dark:text-[#F3F4F8] truncate">
                        {project.name}
                      </h4>
                      <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-[#17182D] dark:text-[#F3F4F8]">
                          {project.clientName}
                        </span>
                        <span>•</span>
                        <span className="px-1.5 py-0.2 rounded bg-white dark:bg-[#12152B] border border-[#EBEDF5] dark:border-[#23284B] text-[10px] font-semibold text-[#743CF5] dark:text-[#C49BFF]">
                          {project.category}
                        </span>
                        {project.closedDate && (
                          <>
                            <span>•</span>
                            <span>{project.closedDate}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      ₹{project.value.toLocaleString('en-IN')}
                    </div>
                    <span className="inline-block mt-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 bg-[#EFFBF5] dark:bg-emerald-950/40 border border-[#DCF6E8] dark:border-emerald-800/40 px-2 py-0.2 rounded-full">
                      Closed
                    </span>
                  </div>
                </div>
              ))}

              {closedProjects.length === 0 && (
                <div className="p-8 text-center rounded-xl border border-dashed border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36]">
                  <Briefcase className="w-8 h-8 text-[#CBD5E1] dark:text-[#9DA3BF]/40 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#17182D] dark:text-[#F3F4F8]">No closed projects yet</p>
                  <p className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                    Deals you successfully close will be highlighted here
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section 5: Pending Payments (Full Width Section) */}
      <div
        id="pending-payments"
        className="bg-white dark:bg-[#12152B] rounded-[16px] border border-[#EBEDF5] dark:border-[#23284B] p-5 sm:p-6 shadow-2xs mb-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-[#EBEDF5] dark:border-[#23284B]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1F2] dark:bg-rose-950/40 text-[#E11D48] dark:text-rose-400 flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#17182D] dark:text-[#F3F4F8]">Pending Payments</h3>
                <span className="text-[11px] font-bold px-2 py-0.2 rounded-full bg-[#FFF1F2] dark:bg-rose-950/40 text-[#E11D48] dark:text-rose-400">
                  {pendingPayments.length} awaiting
                </span>
              </div>
              <p className="text-xs text-[#73788D] dark:text-[#9DA3BF] mt-0.5">
                Invoices awaiting clearance for your assigned accounts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="px-3 py-1.5 rounded-xl bg-[#FFF1F2] dark:bg-rose-950/30 border border-[#FFE4E6] dark:border-rose-900/40 text-xs font-bold text-[#E11D48] dark:text-rose-300">
              Total Pending: ₹{totalPendingAmount.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#EBEDF5] dark:border-[#23284B] text-[#73788D] dark:text-[#9DA3BF] font-semibold">
                <th className="pb-3 pl-1">Invoice</th>
                <th className="pb-3">Client / Company</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Due Date</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Amount</th>
                <th className="pb-3 text-right pr-1">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F9] dark:divide-[#23284B]">
              {pendingPayments.map((p) => (
                <tr key={p.id} className="hover:bg-[#F8F9FD] dark:hover:bg-[#1C2142]/40 transition-colors">
                  <td className="py-3.5 pl-1 font-semibold text-[#17182D] dark:text-[#F3F4F8]">
                    <div className="flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-[#73788D] dark:text-[#9DA3BF]" />
                      <span>{p.invoiceNumber}</span>
                    </div>
                  </td>
                  <td className="py-3.5 font-medium text-[#17182D] dark:text-[#F3F4F8]">{p.company}</td>
                  <td className="py-3.5 text-[#73788D] dark:text-[#9DA3BF]">{p.serviceCategory}</td>
                  <td className="py-3.5">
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
                  <td className="py-3.5">
                    <PaymentStatusDropdown
                      status={p.status}
                      onChange={(newStatus) => updatePayment(p.id, { status: newStatus })}
                    />
                  </td>
                  <td className="py-3.5 text-right font-bold text-[#17182D] dark:text-[#F3F4F8]">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 text-right pr-1">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => updatePayment(p.id, { status: 'Paid' })}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px] border border-emerald-200 dark:border-emerald-800/40 transition-colors"
                        title="Mark payment received"
                      >
                        Mark Paid
                      </button>
                      <button
                        onClick={() => showBackendNotice(`Reminder for ${p.invoiceNumber}`)}
                        className="p-1 rounded-lg border border-[#EBEDF5] dark:border-[#23284B] hover:bg-slate-100 dark:hover:bg-[#1E2347] text-[#73788D] dark:text-[#9DA3BF] transition-colors"
                        title="Send payment reminder email"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {pendingPayments.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#73788D] dark:text-[#9DA3BF] italic">
                    All assigned client invoices are settled in full! Great job.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule Meeting Modal Dialog */}
      <FormDialog
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Schedule Client Meeting"
        subtitle="Set up a demo or strategy review call"
        maxWidth="md"
      >
        <form onSubmit={handleScheduleMeeting} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">Meeting Title *</label>
            <input
              type="text"
              required
              value={meetingForm.title}
              onChange={(e) => setMeetingForm({ ...meetingForm, title: e.target.value })}
              placeholder="e.g. Enterprise Software Demo & Scope"
              className="w-full px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] focus:bg-white dark:focus:bg-[#151934] focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">Prospect / Client Name *</label>
            <input
              type="text"
              required
              value={meetingForm.clientOrLeadName}
              onChange={(e) =>
                setMeetingForm({ ...meetingForm, clientOrLeadName: e.target.value })
              }
              placeholder="e.g. Priya Patel (Global Traders)"
              className="w-full px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] focus:bg-white dark:focus:bg-[#151934] focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">Date</label>
              <input
                type="text"
                value={meetingForm.date}
                onChange={(e) => setMeetingForm({ ...meetingForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] focus:bg-white dark:focus:bg-[#151934] focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">Time</label>
              <input
                type="text"
                value={meetingForm.time}
                onChange={(e) => setMeetingForm({ ...meetingForm, time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] focus:bg-white dark:focus:bg-[#151934] focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">Meeting Mode</label>
              <select
                value={meetingForm.type}
                onChange={(e) =>
                  setMeetingForm({ ...meetingForm, type: e.target.value as Meeting['type'] })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] focus:bg-white dark:focus:bg-[#151934] focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 text-[#17182D] dark:text-[#F3F4F8]"
              >
                <option value="Video Call">Google Meet / Video Call</option>
                <option value="Phone Call">Phone Call</option>
                <option value="In-Person">In-Person Meeting</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">Duration</label>
              <input
                type="text"
                value={meetingForm.duration}
                onChange={(e) => setMeetingForm({ ...meetingForm, duration: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] focus:bg-white dark:focus:bg-[#151934] focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#17182D] dark:text-[#F3F4F8] mb-1">Meeting Link (optional)</label>
            <input
              type="text"
              value={meetingForm.meetingLink}
              onChange={(e) => setMeetingForm({ ...meetingForm, meetingLink: e.target.value })}
              placeholder="https://meet.google.com/..."
              className="w-full px-3 py-2 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-[#F8F9FD] dark:bg-[#171B36] focus:bg-white dark:focus:bg-[#151934] focus:outline-none focus:ring-2 focus:ring-[#743CF5]/20 text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EBEDF5] dark:border-[#23284B]">
            <button
              type="button"
              onClick={() => setIsScheduleModalOpen(false)}
              className="px-4 py-2 border border-[#EBEDF5] dark:border-[#23284B] text-[#73788D] dark:text-[#9DA3BF] rounded-xl hover:bg-slate-50 dark:hover:bg-[#1C2142] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#743CF5] hover:bg-[#632ee0] text-white font-semibold rounded-xl shadow-xs transition-colors"
            >
              Schedule Meeting
            </button>
          </div>
        </form>
      </FormDialog>
    </AppShell>
  );
}
