"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { SearchInput } from '@/components/ui/SearchInput';
import { DateRangeFilter, useDateRangeFilter } from '@/components/ui/DateRangeFilter';
import { FilterTabs, FilterButton } from '@/components/ui/FilterControls';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FormDialog } from '@/components/ui/FormDialog';
import { Task, TaskPriority, TaskStatus } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import { formatDueDate } from '@/lib/finance';
import { OverdueBadge } from '@/components/ui/OverdueBadge';
import {
  Plus,
  CheckSquare,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';

function StaffTasksContent() {
  const { currentUser, tasks, addTask, updateTask, deleteTask } = useCrm();

  const searchParams = useSearchParams();
  const initialStatus = searchParams?.get('status') || 'ALL';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatusTab, setActiveStatusTab] = useState(initialStatus);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    const statusParam = searchParams?.get('status');
    if (statusParam) {
      setActiveStatusTab(statusParam);
    }
  }, [searchParams]);

  const staffId = currentUser.id || 'staff-2';
  const myAssignedTasks = useMemo(() => {
    return tasks.filter((t) => t.assignedStaffId === staffId);
  }, [tasks, staffId]);

  const [taskFormError, setTaskFormError] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    relatedName: 'My Client Account',
    relatedType: 'Lead' as 'Lead' | 'Client',
    dueDate: '',
    priority: 'High' as TaskPriority,
    status: 'Pending' as TaskStatus,
  });

  const tabCounts = useMemo(() => {
    return {
      ALL: myAssignedTasks.length,
      Pending: myAssignedTasks.filter((t) => t.status === 'Pending').length,
      'In Progress': myAssignedTasks.filter((t) => t.status === 'In Progress').length,
      Completed: myAssignedTasks.filter((t) => t.status === 'Completed').length,
    };
  }, [myAssignedTasks]);

  const { filter: dateFilter, setFilter: setDateFilter, matchesDate } = useDateRangeFilter('all');

  const filteredTasks = useMemo(() => {
    return myAssignedTasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.relatedTo.name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTab =
        activeStatusTab === 'ALL' || task.status === activeStatusTab;

      return matchesSearch && matchesTab && matchesDate(task.dueDate);
    });
  }, [myAssignedTasks, searchQuery, activeStatusTab, dateFilter]);

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(taskForm.dueDate)) {
      setTaskFormError('Please choose a valid due date');
      return;
    }
    if (!taskForm.relatedName.trim()) {
      setTaskFormError('Please enter what this task is related to');
      return;
    }
    setTaskFormError('');
    addTask({
      title: taskForm.title,
      description: taskForm.description,
      relatedTo: {
        type: taskForm.relatedType,
        name: taskForm.relatedName,
        id: `rel-${Date.now()}`,
      },
      assignedStaffId: staffId,
      dueDate: taskForm.dueDate,
      priority: taskForm.priority,
      status: taskForm.status,
    });
    setIsAddModalOpen(false);
    setTaskForm({
      title: '',
      description: '',
      relatedName: 'My Client Account',
      relatedType: 'Lead',
      dueDate: '',
      priority: 'High',
      status: 'Pending',
    });
  };

  const toggleTaskStatus = (task: Task) => {
    const nextStatus: TaskStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    updateTask(task.id, { status: nextStatus });
  };

  return (
    <AppShell title="My Tasks" isStaffMode={true}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">
            My Tasks & Follow-ups
          </h2>
          <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
            Your personal queue and client deliverables
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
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
              label: 'All My Tasks',
              count: tabCounts.ALL,
              icon: <CheckSquare className="w-4 h-4 text-[#743CF5] dark:text-[#B47EFF]" />,
            },
            {
              key: 'Pending',
              label: 'Pending',
              count: tabCounts.Pending,
              icon: <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
            },
            {
              key: 'In Progress',
              label: 'In Progress',
              count: tabCounts['In Progress'],
              icon: <AlertCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
            },
            {
              key: 'Completed',
              label: 'Completed',
              count: tabCounts.Completed,
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
            },
          ]}
        />
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search my tasks..."
          />
          <FilterButton label="Filter" />
        </div>
        <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {filteredTasks.map((task) => {
          const isDone = task.status === 'Completed';

          return (
            <div
              key={task.id}
              className={clsx(
                'bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-4 shadow-crm hover:shadow-crmHover transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                isDone && 'bg-slate-50/60 dark:bg-[#171B36]/60 opacity-80'
              )}
            >
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <button
                  onClick={() => toggleTaskStatus(task)}
                  className="mt-0.5 p-1 rounded-md text-crm-slate dark:text-[#9DA3BF] hover:text-crm-primary dark:hover:text-[#B47EFF] hover:bg-blue-50 dark:hover:bg-[#1E2347] transition-colors"
                >
                  <input
                    type="checkbox"
                    readOnly
                    checked={isDone}
                    className="w-4 h-4 rounded border-slate-300 dark:border-[#23284B] text-crm-primary pointer-events-none"
                  />
                </button>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4
                      className={clsx(
                        'text-sm font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight truncate',
                        isDone && 'line-through text-slate-500 dark:text-slate-400'
                      )}
                    >
                      {task.title}
                    </h4>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF] border border-slate-200 dark:border-[#23284B]">
                      {task.relatedTo.type}: {task.relatedTo.name}
                    </span>
                  </div>

                  {task.description && (
                    <p className="text-xs text-crm-slate dark:text-[#9DA3BF] line-clamp-2">{task.description}</p>
                  )}

                  <div className="flex items-center gap-1 text-xs text-crm-slate dark:text-[#9DA3BF] pt-1">
                    <Calendar className="w-3.5 h-3.5 text-crm-slate dark:text-[#9DA3BF]" />
                    <span>Due {formatDueDate(task.dueDate)}</span>
                    <OverdueBadge dueDate={task.dueDate} done={task.status === 'Completed'} />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-[#23284B]">
                <div className="flex items-center gap-2">
                  <StatusBadge status={task.priority} />
                  <StatusBadge status={task.status} />
                </div>

                <button
                  onClick={() => deleteTask(task.id)}
                  className="p-1.5 rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  title="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-12 text-center text-crm-slate dark:text-[#9DA3BF]">
            <CheckSquare className="w-8 h-8 text-crm-slate/40 dark:text-[#9DA3BF]/40 mx-auto mb-2" />
            <p className="font-semibold text-crm-navy dark:text-[#F3F4F8]">No tasks in this category</p>
            <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-1">You are all caught up!</p>
          </div>
        )}
      </div>

      {/* Add Task Modal */}
      <FormDialog
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Create New Personal Task"
        subtitle="Assigned directly to your workspace schedule"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Task Title *</label>
            <input
              type="text"
              required
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="e.g. Call client for renewal confirmation"
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Description</label>
            <textarea
              rows={2}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              placeholder="Agenda or context..."
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Related Entity</label>
              <select
                value={taskForm.relatedType}
                onChange={(e) => setTaskForm({ ...taskForm, relatedType: e.target.value as 'Lead' | 'Client' })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              >
                <option value="Lead">Lead</option>
                <option value="Client">Client</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Entity Name</label>
              <input
                type="text"
                required
                value={taskForm.relatedName}
                onChange={(e) => setTaskForm({ ...taskForm, relatedName: e.target.value })}
                placeholder="e.g. ABC Enterprises"
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Due Date *</label>
              <input
                type="date"
                required
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-1 focus:ring-[#743CF5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Priority</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          {taskFormError && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{taskFormError}</p>
          )}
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
              Add Task
            </button>
          </div>
        </form>
      </FormDialog>
    </AppShell>
  );
}

export default function StaffTasksPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#73788D]">Loading tasks...</div>}>
      <StaffTasksContent />
    </Suspense>
  );
}
