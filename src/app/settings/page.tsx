"use client";

import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FormDialog } from '@/components/ui/FormDialog';
import { Staff, Role } from '@/types/crm';
import { useCrm } from '@/context/CrmContext';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Plus,
  Edit2,
  MoreVertical,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  Save,
} from 'lucide-react';
import { clsx } from 'clsx';

export default function SettingsPage() {
  const {
    companySettings,
    updateCompanySettings,
    staffList,
    addStaffMember,
    updateStaffMember,
  } = useCrm();

  const [isEditCompanyOpen, setIsEditCompanyOpen] = useState(false);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);

  // Edit Company Form state
  const [companyForm, setCompanyForm] = useState({
    companyName: companySettings.companyName,
    email: companySettings.email,
    phone: companySettings.phone,
    address: companySettings.address,
  });

  // Add Staff Form state (Strictly Admin and Staff roles per requirements)
  const [staffForm, setStaffForm] = useState<{
    name: string;
    email: string;
    role: Role;
    status: 'Active' | 'Inactive';
  }>({
    name: '',
    email: '',
    role: 'Staff',
    status: 'Active',
  });

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings(companyForm);
    setIsEditCompanyOpen(false);
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.name || !staffForm.email) return;
    addStaffMember(staffForm);
    setIsAddStaffOpen(false);
    setStaffForm({
      name: '',
      email: '',
      role: 'Staff',
      status: 'Active',
    });
  };

  const toggleStaffRole = (staff: Staff) => {
    const nextRole: Role = staff.role === 'Admin' ? 'Staff' : 'Admin';
    updateStaffMember(staff.id, { role: nextRole });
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
            {staffList.map((staff, idx) => (
              <div key={staff.id} className="py-3.5 space-y-2.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={clsx(
                        'w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-xs',
                        staff.avatarBg
                      )}
                    >
                      {staff.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-crm-navy dark:text-[#F3F4F8] truncate">{staff.name}</div>
                      <div className="text-[11px] text-[#73788D] dark:text-[#9DA3BF] truncate">{staff.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StatusBadge status={staff.role} />
                    <StatusBadge status={staff.status} />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-[#23284B]">
                  <span className="text-[11px] text-[#8E92BC] dark:text-[#9DA3BF]">User #{idx + 1}</span>
                  <button
                    onClick={() => toggleStaffRole(staff)}
                    className="text-xs text-[#743CF5] dark:text-[#B47EFF] font-semibold hover:underline active:scale-95"
                  >
                    Switch to {staff.role === 'Admin' ? 'Staff' : 'Admin'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Staff Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-crm-border dark:border-[#23284B] bg-slate-50/50 dark:bg-[#171B36] text-crm-slate dark:text-[#9DA3BF] font-medium">
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider w-12">#</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Email</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Role</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-crm-border/60 dark:divide-[#23284B]">
                {staffList.map((staff, idx) => (
                  <tr key={staff.id} className="hover:bg-slate-50/80 dark:hover:bg-[#1C2142]/40 transition-colors">
                    <td className="px-4 py-3.5 text-crm-slate dark:text-[#9DA3BF] font-medium">{idx + 1}</td>
                    <td className="px-4 py-3.5 font-semibold text-crm-navy dark:text-[#F3F4F8]">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={clsx(
                            'w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] shadow-xs',
                            staff.avatarBg
                          )}
                        >
                          {staff.initials}
                        </div>
                        <span>{staff.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-crm-slate dark:text-[#9DA3BF]">{staff.email}</td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => toggleStaffRole(staff)}
                        title="Click to toggle between Admin and Staff"
                        className="hover:opacity-80 transition-opacity"
                      >
                        <StatusBadge status={staff.role} />
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={staff.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => toggleStaffRole(staff)}
                        className="text-xs text-crm-primary dark:text-[#B47EFF] font-semibold hover:underline"
                      >
                        Switch to {staff.role === 'Admin' ? 'Staff' : 'Admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
              required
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
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              placeholder="ramesh@company.com"
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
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
            <div>
              <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">Status</label>
              <select
                value={staffForm.status}
                onChange={(e) => setStaffForm({ ...staffForm, status: e.target.value as 'Active' | 'Inactive' })}
                className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] focus:outline-none focus:ring-2 focus:ring-crm-primary/20"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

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
              className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg shadow-sm"
            >
              Add Member
            </button>
          </div>
        </form>
      </FormDialog>
    </AppShell>
  );
}
