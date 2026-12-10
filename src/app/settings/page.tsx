"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { FormDialog } from '@/components/ui/FormDialog';
import { Staff, Role } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import { useRouter } from 'next/navigation';
import { resizeImageToDataUrl } from '@/lib/image';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Plus,
  Edit2,
  KeyRound,
  UserCheck,
  Power,
  Activity,
  Sun,
  Moon,
  Sparkles,
  Copy,
  Check,
  Eye,
  EyeOff,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  Camera,
  Database,
  Lock,
  UserCog,
} from 'lucide-react';
import {
  adminCreateStaff,
  adminUpdateStaff,
  adminResetStaffPassword,
  adminSetStaffStatus,
  switchToStaff,
} from '@/app/actions/auth';
import {
  getActivityLogsAction,
  getDataCountsAction,
  adminClearDataAction,
  type ClearDataScope,
} from '@/app/actions/crm';
import { clsx } from 'clsx';

interface ActivityLogItem {
  id: string;
  realUserId: string;
  effectiveUserId: string;
  action: string;
  entity: string;
  entityId: string;
  details: string | null;
  createdAt: Date | string;
}

export default function SettingsPage() {
  const router = useRouter();
  const {
    companySettings,
    updateCompanySettings,
    staffList,
    leads,
    clients,
    refreshData,
    showToast,
    theme,
    toggleTheme,
  } = useCrm();

  const [isEditCompanyOpen, setIsEditCompanyOpen] = useState(false);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [resetPasswordStaff, setResetPasswordStaff] = useState<Staff | null>(null);

  // Edit Company Form state
  const [companyForm, setCompanyForm] = useState({
    companyName: companySettings.companyName,
    email: companySettings.email,
    phone: companySettings.phone,
    address: companySettings.address,
  });

  // Add Staff Form state
  const [staffForm, setStaffForm] = useState<{
    name: string;
    email: string;
    role: Role;
    initialPassword: string;
    confirmPassword: string;
  }>({
    name: '',
    email: '',
    role: 'Staff',
    initialPassword: '',
    confirmPassword: '',
  });
  const [staffFormError, setStaffFormError] = useState<string | null>(null);
  const [staffSaving, setStaffSaving] = useState(false);

  // Edit Staff Form state
  const editAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [editStaffForm, setEditStaffForm] = useState<{
    name: string;
    email: string;
    role: Role;
    status: 'Active' | 'Inactive';
    phone: string;
    jobTitle: string;
    bio: string;
    avatarUrl: string | null;
    avatarBg: string;
    resetTwoFactor: boolean;
  }>({
    name: '',
    email: '',
    role: 'Staff',
    status: 'Active',
    phone: '',
    jobTitle: '',
    bio: '',
    avatarUrl: null,
    avatarBg: 'bg-blue-100 text-blue-700',
    resetTwoFactor: false,
  });

  // Admin Data Clear state
  const [dataCounts, setDataCounts] = useState<{
    leads: number;
    clients: number;
    payments: number;
    tasks: number;
    meetings: number;
    projects: number;
    notifications: number;
    activityLogs: number;
  } | null>(null);
  const [clearModalScope, setClearModalScope] = useState<{
    scope: ClearDataScope;
    label: string;
    description: string;
  } | null>(null);
  const [clearPassword, setClearPassword] = useState('');
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearError, setClearError] = useState<string | null>(null);
  const [clearingData, setClearingData] = useState(false);

  // Reset Password Form state
  const [resetPwForm, setResetPwForm] = useState({ password: '', confirm: '' });
  const [resetPwError, setResetPwError] = useState<string | null>(null);
  const [showAddPw, setShowAddPw] = useState(false);
  const [copiedAddPw, setCopiedAddPw] = useState(false);
  const [showResetPw, setShowResetPw] = useState(false);
  const [copiedResetPw, setCopiedResetPw] = useState(false);

  const generateStrongPassword = () => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%&*';
    const all = upper + lower + digits + symbols;
    const bytes = new Uint32Array(12);
    window.crypto.getRandomValues(bytes);
    const chars = [
      upper[bytes[0] % upper.length],
      lower[bytes[1] % lower.length],
      digits[bytes[2] % digits.length],
      symbols[bytes[3] % symbols.length],
    ];
    for (let i = 4; i < 12; i++) {
      chars.push(all[bytes[i] % all.length]);
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = bytes[i] % (i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  };

  const copyPassword = async (value: string, which: 'add' | 'reset') => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      if (which === 'add') {
        setCopiedAddPw(true);
        setTimeout(() => setCopiedAddPw(false), 2000);
      } else {
        setCopiedResetPw(true);
        setTimeout(() => setCopiedResetPw(false), 2000);
      }
    } catch {
      showToast('Copy Failed', 'Could not copy to clipboard.', 'warning');
    }
  };

  // Activity Log state
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [activeLoggedInUsers, setActiveLoggedInUsers] = useState<
    Array<{
      id: string;
      name: string;
      initials: string;
      role: string;
      avatarBg: string;
      avatarUrl: string | null;
      sessionCreatedAt: Date | string;
    }>
  >([]);
  const [activityStaffFilter, setActivityStaffFilter] = useState<string>('ALL');
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    async function loadLogs() {
      setLoadingLogs(true);
      const res = await getActivityLogsAction(activityStaffFilter);
      if (active && res.success && res.data) {
        setActivityLogs(res.data);
        setActiveLoggedInUsers(res.activeUsers || []);
      }
      if (active) setLoadingLogs(false);
    }
    loadLogs();
    return () => {
      active = false;
    };
  }, [activityStaffFilter]);

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings(companyForm);
    setIsEditCompanyOpen(false);
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffFormError(null);
    if (staffForm.initialPassword.length < 8) {
      setStaffFormError('Password must be at least 8 characters');
      return;
    }
    if (staffForm.initialPassword !== staffForm.confirmPassword) {
      setStaffFormError('Passwords do not match');
      return;
    }
    setStaffSaving(true);
    const res = await adminCreateStaff({
      name: staffForm.name,
      email: staffForm.email,
      role: staffForm.role,
      initialPassword: staffForm.initialPassword,
    });
    setStaffSaving(false);
    if (!res.success) {
      setStaffFormError(res.error || 'Failed to create staff member');
      return;
    }
    setIsAddStaffOpen(false);
    setStaffForm({
      name: '',
      email: '',
      role: 'Staff',
      initialPassword: '',
      confirmPassword: '',
    });
    await refreshData();
    showToast('Staff Created', `${res.data?.name} has been added.`, 'success');
  };

  const openEditStaffModal = (staff: Staff) => {
    setEditingStaff(staff);
    setEditStaffForm({
      name: staff.name,
      email: staff.email,
      role: staff.role,
      status: staff.status,
      phone: staff.phone || '',
      jobTitle: staff.jobTitle || '',
      bio: staff.bio || '',
      avatarUrl: staff.avatarUrl ?? null,
      avatarBg: staff.avatarBg || 'bg-blue-100 text-blue-700',
      resetTwoFactor: false,
    });
  };

  const loadDataCounts = async () => {
    const res = await getDataCountsAction();
    if (res.success && res.data) {
      setDataCounts(res.data);
    }
  };

  useEffect(() => {
    loadDataCounts();
  }, []);

  const handleClearDataSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clearModalScope) return;
    setClearError(null);
    if (clearModalScope.scope === 'all' && clearConfirmText.trim().toUpperCase() !== 'CLEAR ALL') {
      setClearError('Type CLEAR ALL to confirm wiping all CRM data');
      return;
    }
    if (!clearPassword) {
      setClearError('Admin password is required');
      return;
    }
    setClearingData(true);
    const res = await adminClearDataAction({
      scope: clearModalScope.scope,
      password: clearPassword,
    });
    setClearingData(false);

    if (!res.success) {
      setClearError(res.error || 'Failed to clear data');
      return;
    }

    const clearedLabel = clearModalScope.label;
    setClearModalScope(null);
    setClearPassword('');
    setClearConfirmText('');
    await Promise.all([refreshData(), loadDataCounts()]);
    const logsRes = await getActivityLogsAction(activityStaffFilter);
    if (logsRes.success && logsRes.data) setActivityLogs(logsRes.data);
    showToast('Data Cleared', `${clearedLabel} has been permanently removed.`, 'success');
  };

  const handleEditStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    setStaffSaving(true);
    const res = await adminUpdateStaff(editingStaff.id, {
      name: editStaffForm.name,
      email: editStaffForm.email,
      role: editStaffForm.role,
      status: editStaffForm.status,
      phone: editStaffForm.phone.trim() || null,
      jobTitle: editStaffForm.jobTitle.trim() || null,
      bio: editStaffForm.bio.trim() || null,
      avatarUrl: editStaffForm.avatarUrl,
      avatarBg: editStaffForm.avatarBg,
      resetTwoFactor: editStaffForm.resetTwoFactor,
    });
    setStaffSaving(false);
    if (!res.success) {
      showToast('Error', res.error || 'Failed to update staff', 'warning');
      return;
    }
    setEditingStaff(null);
    await refreshData();
    router.refresh();
    showToast('Staff Updated', 'User profile and permissions have been updated.', 'success');
  };

  const handleToggleStatus = async (staff: Staff) => {
    const nextStatus = staff.status === 'Active' ? 'Inactive' : 'Active';
    const res = await adminSetStaffStatus(staff.id, nextStatus);
    if (!res.success) {
      showToast('Error', res.error || 'Failed to update status', 'warning');
      return;
    }
    await refreshData();
    showToast('Status Updated', `${staff.name} is now ${nextStatus}.`, 'success');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordStaff) return;
    setResetPwError(null);
    if (resetPwForm.password.length < 8) {
      setResetPwError('Password must be at least 8 characters');
      return;
    }
    if (resetPwForm.password !== resetPwForm.confirm) {
      setResetPwError('Passwords do not match');
      return;
    }
    setStaffSaving(true);
    const res = await adminResetStaffPassword(resetPasswordStaff.id, resetPwForm.password);
    setStaffSaving(false);
    if (!res.success) {
      setResetPwError(res.error || 'Failed to reset password');
      return;
    }
    const targetName = resetPasswordStaff.name;
    setResetPasswordStaff(null);
    setResetPwForm({ password: '', confirm: '' });
    showToast('Password Reset', `Password updated and active sessions cleared for ${targetName}.`, 'success');
  };

  const handleSwitchToStaff = async (staffId: string) => {
    const res = await switchToStaff(staffId);
    if (res.success) {
      router.push(res.redirectTo);
      router.refresh();
    } else {
      showToast('Error', res.error || 'Failed to switch account', 'warning');
    }
  };

  const getAssignedCount = (staffId: string) => {
    const lCount = leads.filter((l) => l.assignedStaffId === staffId).length;
    const cCount = clients.filter((c) => c.assignedStaffId === staffId).length;
    return { leads: lCount, clients: cCount };
  };

  const formatLastLogin = (val?: string | Date | null) => {
    if (!val) return 'Never';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return 'Never';
    return d.toLocaleString();
  };

  return (
    <AppShell title="Settings">
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-crm-navy dark:text-[#F3F4F8] tracking-tight">Settings</h2>
        <p className="text-xs sm:text-sm text-crm-slate dark:text-[#9DA3BF] mt-0.5">
          Organization profiles, preferences and team access permissions
        </p>
      </div>

      <div className="space-y-6">
        {/* Appearance / Theme Card */}
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8]">Appearance</h3>
              <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
                Switch between Light Mode and Dark Mode
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'light') toggleTheme();
                }}
                className={clsx(
                  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all',
                  theme === 'light'
                    ? 'border-[#743CF5] bg-[#F5F0FF] text-[#743CF5] ring-2 ring-[#743CF5]/20'
                    : 'border-crm-border dark:border-[#23284B] text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#171B36]'
                )}
              >
                <Sun className="w-4 h-4" />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'dark') toggleTheme();
                }}
                className={clsx(
                  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all',
                  theme === 'dark'
                    ? 'border-[#B8F527] bg-[#B8F527]/15 text-[#B8F527] lg:border-[#743CF5] lg:bg-[#743CF5]/20 lg:text-[#B47EFF] ring-2 ring-[#B8F527]/20 lg:ring-[#743CF5]/20'
                    : 'border-crm-border dark:border-[#23284B] text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#171B36]'
                )}
              >
                <Moon className="w-4 h-4" />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>
        </div>

        {/* General Settings Card */}
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-crm-border dark:border-[#23284B]">
            <div>
              <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8]">General Settings</h3>
              <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">Core company identification and contact details</p>
            </div>
            <button
              onClick={() => {
                setCompanyForm(companySettings);
                setIsEditCompanyOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-crm-border dark:border-[#23284B] text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] hover:text-crm-primary dark:hover:text-[#B47EFF] hover:border-crm-primary dark:hover:border-[#743CF5]/50 transition-all shadow-xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Details</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Company Name */}
            <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-slate-50/60 dark:bg-[#171B36] flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] flex items-center justify-center shrink-0 border border-[#EDE5FF] dark:border-[#743CF5]/30">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider">Company Name</span>
                <p className="text-sm font-bold text-[#17182D] dark:text-[#F3F4F8] mt-0.5">{companySettings.companyName}</p>
              </div>
            </div>

            {/* Email */}
            <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-slate-50/60 dark:bg-[#171B36] flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 border border-emerald-200 dark:border-emerald-800/40">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider">Support Email</span>
                <p className="text-sm font-bold text-[#17182D] dark:text-[#F3F4F8] mt-0.5">{companySettings.email}</p>
              </div>
            </div>

            {/* Phone */}
            <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-slate-50/60 dark:bg-[#171B36] flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] flex items-center justify-center shrink-0 border border-[#EDE5FF] dark:border-[#743CF5]/30">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider">Phone</span>
                <p className="text-sm font-bold text-[#17182D] dark:text-[#F3F4F8] mt-0.5">{companySettings.phone}</p>
              </div>
            </div>

            {/* Address */}
            <div className="p-3.5 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-slate-50/60 dark:bg-[#171B36] flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-200 dark:border-amber-800/40">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-[#73788D] dark:text-[#9DA3BF] uppercase tracking-wider">Headquarters Address</span>
                <p className="text-sm font-bold text-[#17182D] dark:text-[#F3F4F8] mt-0.5">{companySettings.address}</p>
              </div>
            </div>
          </div>
        </div>

        {/* User Management Card */}
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-crm-border dark:border-[#23284B]">
            <div>
              <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8]">User Management</h3>
              <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
                Staff member accounts and role-based permissions (Admin & Staff)
              </p>
            </div>
            <button
              onClick={() => setIsAddStaffOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white rounded-lg text-xs font-semibold shadow-sm transition-all self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add User</span>
            </button>
          </div>

          {/* Mobile Staff Cards View */}
          <div className="block sm:hidden divide-y divide-[#EBEDF5] dark:divide-[#23284B]">
            {staffList.map((staff) => {
              const counts = getAssignedCount(staff.id);
              return (
                <div key={staff.id} className="py-3.5 space-y-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        name={staff.name}
                        initials={staff.initials}
                        avatarBg={staff.avatarBg}
                        avatarUrl={staff.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-xs text-crm-navy dark:text-[#F3F4F8] truncate flex items-center gap-1.5">
                          <span>{staff.name}</span>
                          {staff.twoFactorEnabled && (
                            <span title="2FA Enabled" className="text-emerald-600 inline-flex">
                              <ShieldCheck className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] truncate">{staff.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge status={staff.role} />
                      <StatusBadge status={staff.status} />
                    </div>
                  </div>
                  <div className="text-[11px] text-crm-slate dark:text-[#9DA3BF] flex items-center justify-between">
                    <span>Leads: {counts.leads} · Clients: {counts.clients}</span>
                    <span>Last login: {formatLastLogin(staff.lastLoginAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-[#23284B]">
                    <button
                      onClick={() => openEditStaffModal(staff)}
                      className="text-xs text-crm-primary font-semibold hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        setResetPasswordStaff(staff);
                        setResetPwForm({ password: '', confirm: '' });
                        setResetPwError(null);
                      }}
                      className="text-xs text-amber-600 font-semibold hover:underline"
                    >
                      Reset Password
                    </button>
                    <button
                      onClick={() => handleToggleStatus(staff)}
                      className="text-xs text-slate-600 dark:text-[#9DA3BF] font-semibold hover:underline"
                    >
                      {staff.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                    {staff.status === 'Active' && staff.role === 'Staff' && (
                      <button
                        onClick={() => handleSwitchToStaff(staff.id)}
                        className="text-xs text-emerald-600 font-semibold hover:underline"
                      >
                        Switch
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Staff Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-crm-border dark:border-[#23284B] bg-slate-50/50 dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF] font-medium">
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Email</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Role</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Assigned</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Last Login</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-crm-border/60 dark:divide-[#23284B]">
                {staffList.map((staff) => {
                  const counts = getAssignedCount(staff.id);
                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/80 dark:hover:bg-[#1C2142]/40 transition-colors">
                      <td className="px-4 py-3.5 font-semibold text-crm-navy dark:text-[#F3F4F8]">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar
                            name={staff.name}
                            initials={staff.initials}
                            avatarBg={staff.avatarBg}
                            avatarUrl={staff.avatarUrl}
                            size="sm"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span>{staff.name}</span>
                              {staff.twoFactorEnabled && (
                                <span title="2FA Enabled" className="text-emerald-600 inline-flex">
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </div>
                            {staff.jobTitle && (
                              <div className="text-[10px] font-normal text-crm-slate dark:text-[#9DA3BF]">
                                {staff.jobTitle}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-crm-slate dark:text-[#9DA3BF]">{staff.email}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={staff.role} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={staff.status} />
                      </td>
                      <td className="px-4 py-3.5 text-crm-slate dark:text-[#9DA3BF]">
                        {counts.leads} leads · {counts.clients} clients
                      </td>
                      <td className="px-4 py-3.5 text-crm-slate dark:text-[#9DA3BF]">
                        {formatLastLogin(staff.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openEditStaffModal(staff)}
                            title="Edit staff"
                            className="p-1.5 rounded-lg border border-crm-border dark:border-[#23284B] text-crm-navy dark:text-[#F3F4F8] hover:text-crm-primary"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setResetPasswordStaff(staff);
                              setResetPwForm({ password: '', confirm: '' });
                              setResetPwError(null);
                            }}
                            title="Reset password"
                            className="p-1.5 rounded-lg border border-crm-border dark:border-[#23284B] text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(staff)}
                            title={staff.status === 'Active' ? 'Deactivate' : 'Activate'}
                            className={clsx(
                              'p-1.5 rounded-lg border border-crm-border dark:border-[#23284B]',
                              staff.status === 'Active'
                                ? 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                                : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                            )}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          {staff.status === 'Active' && staff.role === 'Staff' && (
                            <button
                              onClick={() => handleSwitchToStaff(staff.id)}
                              title="Switch to this account"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] font-semibold hover:opacity-90"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Switch</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity Log Card */}
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-crm-border dark:border-[#23284B]">
            <div>
              <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8] flex items-center gap-2">
                <Activity className="w-4 h-4 text-crm-primary dark:text-[#B47EFF]" />
                <span>Security &amp; Activity Audit Log</span>
              </h3>
              <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
                Latest 200 authentication, impersonation, and data change events
              </p>
            </div>
            <select
              aria-label="Filter activity log by staff"
              value={activityStaffFilter}
              onChange={(e) => setActivityStaffFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            >
              <option value="ALL">All Staff</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
          </div>

          {/* Currently Logged In Users (No IP shown) */}
          {activeLoggedInUsers.length > 0 && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-2 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Currently Logged In ({activeLoggedInUsers.length})</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeLoggedInUsers.map((u) => (
                  <div
                    key={u.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#171B36] border border-emerald-200/80 dark:border-emerald-800/40 text-xs"
                  >
                    <UserAvatar
                      name={u.name}
                      initials={u.initials}
                      avatarBg={u.avatarBg}
                      avatarUrl={u.avatarUrl}
                      size="xs"
                    />
                    <span className="font-semibold text-crm-navy dark:text-[#F3F4F8]">{u.name}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#12152B] text-crm-slate dark:text-[#9DA3BF]">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadingLogs ? (
            <p className="text-xs text-crm-slate dark:text-[#9DA3BF] py-4">Loading audit log...</p>
          ) : activityLogs.length === 0 ? (
            <p className="text-xs text-crm-slate dark:text-[#9DA3BF] py-4 italic">No activity recorded yet.</p>
          ) : (
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF]">
                  <tr className="border-b border-crm-border dark:border-[#23284B]">
                    <th className="px-3 py-2.5 font-semibold uppercase tracking-wider">Time</th>
                    <th className="px-3 py-2.5 font-semibold uppercase tracking-wider">User</th>
                    <th className="px-3 py-2.5 font-semibold uppercase tracking-wider">Action</th>
                    <th className="px-3 py-2.5 font-semibold uppercase tracking-wider">Entity</th>
                    <th className="px-3 py-2.5 font-semibold uppercase tracking-wider">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-crm-border/60 dark:divide-[#23284B]">
                  {activityLogs.map((log) => {
                    const actor = staffList.find((s) => s.id === log.realUserId);
                    const cleanDetails = (log.details || log.entityId).replace(/\s+from IP\s+\S+/gi, '');
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1C2142]/40">
                        <td className="px-3 py-2.5 text-crm-slate dark:text-[#9DA3BF] whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-crm-navy dark:text-[#F3F4F8] whitespace-nowrap">
                          {actor ? `${actor.name} (${actor.role})` : log.realUserId === 'anonymous' ? 'Guest' : 'System'}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-crm-navy dark:text-[#F3F4F8] whitespace-nowrap">
                          {log.action}
                        </td>
                        <td className="px-3 py-2.5 text-crm-slate dark:text-[#9DA3BF] whitespace-nowrap">
                          {log.entity}
                        </td>
                        <td className="px-3 py-2.5 text-crm-navy dark:text-[#D7DAE7]">
                          {cleanDetails}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Profile & Two-Step Verification Quick Access */}
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8] flex items-center gap-2">
              <UserCog className="w-4 h-4 text-crm-primary dark:text-[#B47EFF]" />
              <span>My Profile, Photo &amp; Two-Step Verification (2FA)</span>
            </h3>
            <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
              Edit your profile picture, bio, contact details, password, or configure 2-Step Verification for your Admin account.
            </p>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] border border-[#E9DDFF] dark:border-[#743CF5]/30 text-xs font-semibold hover:bg-[#EDE5FF] transition-colors shrink-0"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Manage Profile &amp; 2FA</span>
          </Link>
        </div>

        {/* Admin Data Management & Clear All Data (Admin Only) */}
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-rose-200 dark:border-rose-900/50 p-5 sm:p-6 shadow-crm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-rose-100 dark:border-rose-900/40">
            <div>
              <h3 className="text-base font-bold text-rose-700 dark:text-rose-400 flex items-center gap-2">
                <Database className="w-4 h-4" />
                <span>Admin Data Management &amp; Reset</span>
              </h3>
              <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
                Permanently remove specific modules or clear all CRM data. Admin password verification is required for every action.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50 text-[11px] font-bold self-start sm:self-auto">
              <Lock className="w-3 h-3" />
              <span>Admin Password Required</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
            {[
              {
                scope: 'leads' as ClearDataScope,
                label: 'Clear Leads',
                description: 'Deletes all leads, lead notes, and follow-ups.',
                count: dataCounts ? `${dataCounts.leads} leads` : '...',
              },
              {
                scope: 'clients' as ClearDataScope,
                label: 'Clear Clients',
                description: 'Deletes all client records and client activities.',
                count: dataCounts ? `${dataCounts.clients} clients` : '...',
              },
              {
                scope: 'payments' as ClearDataScope,
                label: 'Clear Payments',
                description: 'Deletes all invoices and payment records.',
                count: dataCounts ? `${dataCounts.payments} invoices` : '...',
              },
              {
                scope: 'tasks_meetings' as ClearDataScope,
                label: 'Clear Tasks & Meetings',
                description: 'Deletes all tasks and scheduled meetings.',
                count: dataCounts ? `${dataCounts.tasks} tasks · ${dataCounts.meetings} meetings` : '...',
              },
              {
                scope: 'projects' as ClearDataScope,
                label: 'Clear Projects',
                description: 'Deletes all project records.',
                count: dataCounts ? `${dataCounts.projects} projects` : '...',
              },
              {
                scope: 'notifications_logs' as ClearDataScope,
                label: 'Clear Notifications & Logs',
                description: 'Deletes all notifications and audit log entries.',
                count: dataCounts ? `${dataCounts.notifications} alerts · ${dataCounts.activityLogs} logs` : '...',
              },
            ].map((item) => (
              <div
                key={item.scope}
                className="p-4 rounded-xl border border-[#EBEDF5] dark:border-[#23284B] bg-slate-50/60 dark:bg-[#171B36] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-crm-navy dark:text-[#F3F4F8]">{item.label}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-[#12152B] border border-[#EBEDF5] dark:border-[#23284B] text-crm-slate dark:text-[#9DA3BF]">
                      {item.count}
                    </span>
                  </div>
                  <p className="text-[11px] text-crm-slate dark:text-[#9DA3BF] mt-1">{item.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setClearError(null);
                    setClearPassword('');
                    setClearConfirmText('');
                    setClearModalScope(item);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-[#12152B] hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              </div>
            ))}
          </div>

          {/* Full Clear All Data Banner */}
          <div className="p-4 rounded-xl bg-rose-50/80 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-rose-900 dark:text-rose-300">
                  Full Clear All CRM Data
                </h4>
                <p className="text-[11px] text-rose-700 dark:text-rose-300/80 mt-0.5">
                  Wipes all Leads, Clients, Payments, Tasks, Meetings, Projects, Notifications, and Activity Logs. Admin &amp; Staff login accounts and Company Settings are preserved.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setClearError(null);
                setClearPassword('');
                setClearConfirmText('');
                setClearModalScope({
                  scope: 'all',
                  label: 'All CRM Data',
                  description:
                    'This will permanently delete ALL Leads, Clients, Payments, Tasks, Meetings, Projects, Notifications, and Activity Logs.',
                });
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Data</span>
            </button>
          </div>
        </div>
      </div>

      {/* Edit Company Modal */}
      <FormDialog
        isOpen={isEditCompanyOpen}
        onClose={() => setIsEditCompanyOpen(false)}
        title="Edit Organization Details"
        subtitle="Update corporate name, email and official address"
      >
        <form onSubmit={handleSaveCompany} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Company Name</label>
            <input
              type="text"
              required
              value={companyForm.companyName}
              onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Company Email</label>
            <input
              type="email"
              value={companyForm.email}
              onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Phone</label>
            <input
              type="tel"
              required
              value={companyForm.phone}
              onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Address</label>
            <input
              type="text"
              required
              value={companyForm.address}
              onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>

          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditCompanyOpen(false)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg shadow-sm"
            >
              Save Changes
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Add User Modal */}
      <FormDialog
        isOpen={isAddStaffOpen}
        onClose={() => setIsAddStaffOpen(false)}
        title="Add Team Member"
        subtitle="Invite a new user with Admin or Staff privileges"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={staffForm.name}
              onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
              placeholder="e.g. Ramesh Varma"
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Email Address (Optional)</label>
            <input
              type="email"
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              placeholder="ramesh@company.com"
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Role *</label>
            <select
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as Role })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            >
              <option value="Staff">Staff</option>
              <option value="Admin">Admin</option>
            </select>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8]">
                Initial Password *
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const pw = generateStrongPassword();
                    setStaffForm({ ...staffForm, initialPassword: pw, confirmPassword: pw });
                    setShowAddPw(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] text-[11px] font-semibold hover:opacity-90"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Generate</span>
                </button>
                {staffForm.initialPassword && (
                  <button
                    type="button"
                    onClick={() => copyPassword(staffForm.initialPassword, 'add')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-crm-border dark:border-[#23284B] text-[11px] font-semibold text-crm-navy dark:text-[#F3F4F8]"
                  >
                    {copiedAddPw ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedAddPw ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <input
                  type={showAddPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={staffForm.initialPassword}
                  onChange={(e) => setStaffForm({ ...staffForm, initialPassword: e.target.value })}
                  placeholder="Min 8 characters"
                  className="w-full pl-3 pr-9 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
                />
                <button
                  type="button"
                  onClick={() => setShowAddPw(!showAddPw)}
                  aria-label={showAddPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-crm-slate hover:text-crm-navy"
                >
                  {showAddPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div>
                <input
                  type={showAddPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={staffForm.confirmPassword}
                  onChange={(e) => setStaffForm({ ...staffForm, confirmPassword: e.target.value })}
                  placeholder="Confirm password"
                  className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
                />
              </div>
            </div>
          </div>

          {staffFormError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{staffFormError}</p>
          )}

          <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200/50 dark:border-blue-800/40 text-[11px] text-crm-slate dark:text-[#9DA3BF]">
            <strong>Permissions Note:</strong> Admin role grants access to company revenue, billing, staff administration, and reports. Staff role is restricted to assigned leads and tasks.
          </div>

          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddStaffOpen(false)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF] hover:bg-slate-50 dark:hover:bg-[#1C2142]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={staffSaving}
              className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-60"
            >
              {staffSaving ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Edit Staff Modal (Full Edit: Photo, Details, Role, Status, 2FA Reset) */}
      <FormDialog
        isOpen={Boolean(editingStaff)}
        onClose={() => setEditingStaff(null)}
        title="Edit Team Member"
        subtitle="Update profile picture, personal details, role, status, or security"
      >
        <form onSubmit={handleEditStaff} className="space-y-4">
          {/* Avatar upload row */}
          <div className="flex items-center gap-4 pb-3 border-b border-crm-border dark:border-[#23284B]">
            <div className="relative">
              <UserAvatar
                name={editStaffForm.name || 'User'}
                initials={editingStaff?.initials || 'U'}
                avatarBg={editStaffForm.avatarBg}
                avatarUrl={editStaffForm.avatarUrl}
                size="lg"
              />
              <button
                type="button"
                onClick={() => editAvatarInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-crm-primary text-white flex items-center justify-center shadow"
                title="Change photo"
              >
                <Camera className="w-3 h-3" />
              </button>
              <input
                ref={editAvatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const dataUrl = await resizeImageToDataUrl(file, 256);
                    setEditStaffForm((prev) => ({ ...prev, avatarUrl: dataUrl }));
                  } catch (err) {
                    showToast('Upload Error', err instanceof Error ? err.message : 'Invalid image', 'warning');
                  } finally {
                    if (editAvatarInputRef.current) editAvatarInputRef.current.value = '';
                  }
                }}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => editAvatarInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] text-[11px] font-semibold"
              >
                {editStaffForm.avatarUrl ? 'Change Photo' : 'Add Photo'}
              </button>
              {editStaffForm.avatarUrl && (
                <button
                  type="button"
                  onClick={() => setEditStaffForm((prev) => ({ ...prev, avatarUrl: null }))}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-[11px] font-semibold"
                >
                  Remove Photo
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={editStaffForm.name}
                onChange={(e) => setEditStaffForm({ ...editStaffForm, name: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Email Address (Optional)</label>
              <input
                type="email"
                value={editStaffForm.email}
                onChange={(e) => setEditStaffForm({ ...editStaffForm, email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Phone</label>
              <input
                type="tel"
                value={editStaffForm.phone}
                onChange={(e) => setEditStaffForm({ ...editStaffForm, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Job Title</label>
              <input
                type="text"
                value={editStaffForm.jobTitle}
                onChange={(e) => setEditStaffForm({ ...editStaffForm, jobTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Bio</label>
            <textarea
              rows={2}
              maxLength={400}
              value={editStaffForm.bio}
              onChange={(e) => setEditStaffForm({ ...editStaffForm, bio: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Role</label>
              <select
                value={editStaffForm.role}
                onChange={(e) => setEditStaffForm({ ...editStaffForm, role: e.target.value as Role })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              >
                <option value="Staff">Staff</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Status</label>
              <select
                value={editStaffForm.status}
                onChange={(e) => setEditStaffForm({ ...editStaffForm, status: e.target.value as 'Active' | 'Inactive' })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {editingStaff?.twoFactorEnabled && (
            <label className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={editStaffForm.resetTwoFactor}
                onChange={(e) => setEditStaffForm({ ...editStaffForm, resetTwoFactor: e.target.checked })}
                className="rounded accent-amber-600"
              />
              <span>Disable / Reset Two-Step Verification (2FA) for this user</span>
            </label>
          )}

          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingStaff(null)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={staffSaving}
              className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg disabled:opacity-60"
            >
              {staffSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Admin Clear Data Password Confirmation Modal */}
      <FormDialog
        isOpen={Boolean(clearModalScope)}
        onClose={() => setClearModalScope(null)}
        title={clearModalScope ? `Confirm: ${clearModalScope.label}` : 'Clear Data'}
        subtitle="This action is permanent and cannot be undone"
      >
        <form onSubmit={handleClearDataSubmit} className="space-y-4">
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
            {clearModalScope?.description}
          </div>

          {clearModalScope?.scope === 'all' && (
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
                Type <span className="font-mono font-bold text-rose-600">CLEAR ALL</span> to confirm *
              </label>
              <input
                type="text"
                required
                placeholder="CLEAR ALL"
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Enter Admin Password *
            </label>
            <input
              type="password"
              required
              autoFocus={clearModalScope?.scope !== 'all'}
              placeholder="Your admin password"
              value={clearPassword}
              onChange={(e) => setClearPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>

          {clearError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{clearError}</p>}

          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setClearModalScope(null)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={clearingData}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg disabled:opacity-60"
            >
              {clearingData ? 'Clearing...' : `Permanently ${clearModalScope?.label || 'Clear'}`}
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Reset Staff Password Modal */}
      <FormDialog
        isOpen={Boolean(resetPasswordStaff)}
        onClose={() => setResetPasswordStaff(null)}
        title={`Reset Password${resetPasswordStaff ? ` — ${resetPasswordStaff.name}` : ''}`}
        subtitle="Setting a new password will immediately sign out all active sessions for this user"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8]">New Password (min 8 chars) *</label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const pw = generateStrongPassword();
                    setResetPwForm({ password: pw, confirm: pw });
                    setShowResetPw(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] text-[11px] font-semibold hover:opacity-90"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Generate</span>
                </button>
                {resetPwForm.password && (
                  <button
                    type="button"
                    onClick={() => copyPassword(resetPwForm.password, 'reset')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-crm-border dark:border-[#23284B] text-[11px] font-semibold text-crm-navy dark:text-[#F3F4F8]"
                  >
                    {copiedResetPw ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedResetPw ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
            </div>
            <div className="relative">
              <input
                type={showResetPw ? 'text' : 'password'}
                required
                minLength={8}
                value={resetPwForm.password}
                onChange={(e) => setResetPwForm({ ...resetPwForm, password: e.target.value })}
                className="w-full pl-3 pr-9 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
              <button
                type="button"
                onClick={() => setShowResetPw(!showResetPw)}
                aria-label={showResetPw ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-crm-slate hover:text-crm-navy"
              >
                {showResetPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Confirm Password *</label>
            <input
              type={showResetPw ? 'text' : 'password'}
              required
              minLength={8}
              value={resetPwForm.confirm}
              onChange={(e) => setResetPwForm({ ...resetPwForm, confirm: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          {resetPwError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{resetPwError}</p>
          )}
          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetPasswordStaff(null)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={staffSaving}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg disabled:opacity-60"
            >
              {staffSaving ? 'Resetting...' : 'Reset Password'}
            </button>
          </div>
        </form>
      </FormDialog>
    </AppShell>
  );
}
