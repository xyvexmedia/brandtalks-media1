"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Trash2,
  Save,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  User as UserIcon,
  Phone,
  Briefcase,
  Mail,
} from 'lucide-react';
import { useCrm } from '@/context/CrmContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FormDialog } from '@/components/ui/FormDialog';
import { resizeImageToDataUrl } from '@/lib/image';
import {
  updateOwnProfile,
  changeOwnPassword,
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
  regenerateBackupCodes,
} from '@/app/actions/auth';
import { clsx } from 'clsx';

const AVATAR_BG_OPTIONS = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-indigo-100 text-indigo-700',
  'bg-rose-100 text-rose-700',
];

export const ProfileEditor: React.FC = () => {
  const router = useRouter();
  const { currentUser, realUser, isSwitched, updateCurrentUserLocal, refreshData, showToast } = useCrm();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    name: currentUser.name || '',
    email: currentUser.email || '',
    phone: currentUser.phone || '',
    jobTitle: currentUser.jobTitle || '',
    bio: currentUser.bio || '',
    avatarUrl: currentUser.avatarUrl ?? null as string | null,
    avatarBg: currentUser.avatarBg || AVATAR_BG_OPTIONS[0],
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    setForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      phone: currentUser.phone || '',
      jobTitle: currentUser.jobTitle || '',
      bio: currentUser.bio || '',
      avatarUrl: currentUser.avatarUrl ?? null,
      avatarBg: currentUser.avatarBg || AVATAR_BG_OPTIONS[0],
    });
  }, [
    currentUser.id,
    currentUser.name,
    currentUser.email,
    currentUser.phone,
    currentUser.jobTitle,
    currentUser.bio,
    currentUser.avatarUrl,
    currentUser.avatarBg,
  ]);

  // Password state
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  // 2FA state
  const [twoFaEnabled, setTwoFaEnabled] = useState(Boolean(realUser?.twoFactorEnabled ?? currentUser.twoFactorEnabled));
  useEffect(() => {
    setTwoFaEnabled(Boolean(realUser?.twoFactorEnabled ?? currentUser.twoFactorEnabled));
  }, [realUser?.twoFactorEnabled, currentUser.twoFactorEnabled]);

  const [setupData, setSetupData] = useState<{
    secret: string;
    qrDataUrl: string;
    otpAuthUri: string;
  } | null>(null);
  const [setupCode, setSetupCode] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupLoading, setSetupLoading] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [copiedBackup, setCopiedBackup] = useState(false);

  const [isDisable2FaOpen, setIsDisable2FaOpen] = useState(false);
  const [disableForm, setDisableForm] = useState({ password: '', code: '' });
  const [disableError, setDisableError] = useState<string | null>(null);
  const [disableLoading, setDisableLoading] = useState(false);

  const [isRegenOpen, setIsRegenOpen] = useState(false);
  const [regenPassword, setRegenPassword] = useState('');
  const [regenError, setRegenError] = useState<string | null>(null);
  const [regenLoading, setRegenLoading] = useState(false);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file, 256);
      setForm((prev) => ({ ...prev, avatarUrl: dataUrl }));
    } catch (err) {
      showToast('Upload Error', err instanceof Error ? err.message : 'Failed to process image', 'warning');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Validation Error', 'Name is required.', 'warning');
      return;
    }
    setSavingProfile(true);
    const res = await updateOwnProfile({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      jobTitle: form.jobTitle.trim() || null,
      bio: form.bio.trim() || null,
      avatarUrl: form.avatarUrl,
      avatarBg: form.avatarBg,
    });
    setSavingProfile(false);

    if (!res.success) {
      showToast('Update Failed', res.error || 'Could not update profile', 'warning');
      return;
    }
    if (!res.data) return;

    updateCurrentUserLocal(res.data);
    await refreshData();
    router.refresh();
    showToast('Profile Updated', 'Your profile details and photo have been saved.', 'success');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (pwForm.next.length < 8) {
      setPwError('New password must be at least 8 characters');
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError('Passwords do not match');
      return;
    }
    setPwSaving(true);
    const res = await changeOwnPassword(pwForm.current, pwForm.next);
    setPwSaving(false);
    if (!res.success) {
      setPwError(res.error || 'Failed to update password');
      return;
    }
    setPwForm({ current: '', next: '', confirm: '' });
    showToast('Password Updated', 'Your password has been changed.', 'success');
  };

  const handleStart2Fa = async () => {
    setSetupError(null);
    setSetupLoading(true);
    const res = await beginTwoFactorSetup();
    setSetupLoading(false);
    if (!res.success) {
      showToast('Error', res.error || 'Failed to start 2FA setup', 'warning');
      return;
    }
    setSetupData({
      secret: res.secret,
      qrDataUrl: res.qrDataUrl,
      otpAuthUri: res.otpAuthUri,
    });
    setSetupCode('');
  };

  const handleConfirm2Fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupData) return;
    setSetupError(null);
    setSetupLoading(true);
    const res = await confirmTwoFactorSetup(setupData.secret, setupCode);
    setSetupLoading(false);
    if (!res.success) {
      setSetupError(res.error || 'Invalid code');
      return;
    }
    setTwoFaEnabled(true);
    setSetupData(null);
    setSetupCode('');
    setBackupCodes(res.backupCodes);
    router.refresh();
    showToast('2FA Enabled', 'Two-Step Verification is now active on your account.', 'success');
  };

  const handleDisable2Fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setDisableError(null);
    setDisableLoading(true);
    const res = await disableTwoFactor(disableForm.password, disableForm.code);
    setDisableLoading(false);
    if (!res.success) {
      setDisableError(res.error || 'Failed to disable 2FA');
      return;
    }
    setTwoFaEnabled(false);
    setBackupCodes(null);
    setIsDisable2FaOpen(false);
    setDisableForm({ password: '', code: '' });
    router.refresh();
    showToast('2FA Disabled', 'Two-Step Verification has been turned off.', 'info');
  };

  const handleRegenerateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegenError(null);
    setRegenLoading(true);
    const res = await regenerateBackupCodes(regenPassword);
    setRegenLoading(false);
    if (!res.success) {
      setRegenError(res.error || 'Failed to regenerate backup codes');
      return;
    }
    setBackupCodes(res.backupCodes);
    setIsRegenOpen(false);
    setRegenPassword('');
    showToast('Backup Codes Updated', 'Save your new recovery codes in a safe place.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* 1. Profile Details & Picture Card */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-crm-border dark:border-[#23284B]">
          <div>
            <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8] flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-crm-primary" />
              <span>Edit Profile &amp; Photo</span>
            </h3>
            <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
              Update your profile picture, contact info, job title, and bio
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={currentUser.role} />
            <StatusBadge status={currentUser.status} />
          </div>
        </div>

        {/* Avatar Upload Row */}
        <div className="py-5 flex flex-col sm:flex-row items-center gap-5 border-b border-crm-border dark:border-[#23284B]">
          <div className="relative group">
            <UserAvatar
              name={form.name || currentUser.name}
              initials={currentUser.initials}
              avatarBg={form.avatarBg}
              avatarUrl={form.avatarUrl}
              size="xl"
              className="ring-4 ring-[#F5F0FF] dark:ring-[#23284B]"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-crm-primary hover:bg-crm-primaryHover text-white shadow-md flex items-center justify-center transition-transform active:scale-95"
              title="Upload profile picture"
              aria-label="Upload profile picture"
            >
              {uploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#B47EFF] border border-[#E9DDFF] dark:border-[#743CF5]/30 text-xs font-semibold hover:bg-[#EDE5FF] transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{form.avatarUrl ? 'Change Photo' : 'Add Profile Picture'}</span>
              </button>
              {form.avatarUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, avatarUrl: null }))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-xs font-semibold hover:bg-rose-100 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="text-[11px] text-crm-slate dark:text-[#9DA3BF]">Fallback Badge Color:</span>
              {AVATAR_BG_OPTIONS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, avatarBg: bg }))}
                  className={clsx(
                    'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-transform',
                    bg,
                    form.avatarBg === bg ? 'ring-2 ring-crm-primary scale-110' : 'opacity-70 hover:opacity-100'
                  )}
                  aria-label="Select avatar color"
                >
                  {currentUser.initials}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Editable Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <UserIcon className="w-3.5 h-3.5 text-crm-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full pl-8 pr-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Email Address <span className="text-[11px] font-normal text-crm-slate">(Optional)</span>
            </label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-crm-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full pl-8 pr-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-crm-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full pl-8 pr-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Job Title / Designation
            </label>
            <div className="relative">
              <Briefcase className="w-3.5 h-3.5 text-crm-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="e.g. Senior Account Manager"
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                className="w-full pl-8 pr-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Bio / About
            </label>
            <textarea
              rows={3}
              maxLength={400}
              placeholder="Short bio or notes about your role..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8] resize-none"
            />
          </div>
        </div>

        <div className="pt-4 mt-4 border-t border-crm-border dark:border-[#23284B] flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingProfile ? 'Saving...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>

      {/* 2. Two-Step Verification (2FA) Card */}
      {!isSwitched && (
        <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8] flex items-center gap-2">
                {twoFaEnabled ? (
                  <ShieldCheck className="w-4.5 h-4.5 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-4.5 h-4.5 text-amber-500" />
                )}
                <span>Two-Step Verification (2FA)</span>
                <span
                  className={clsx(
                    'text-[10px] font-bold px-2 py-0.5 rounded-full border',
                    twoFaEnabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
                      : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
                  )}
                >
                  {twoFaEnabled ? 'Enabled' : 'Not Enabled'}
                </span>
              </h3>
              <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-1">
                Protect your account with an authenticator app (Google Authenticator, Authy, 1Password) in addition to your password.
              </p>
            </div>

            {!twoFaEnabled && !setupData && (
              <button
                type="button"
                onClick={handleStart2Fa}
                disabled={setupLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold shadow-xs transition-colors shrink-0 disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{setupLoading ? 'Preparing...' : 'Set Up 2FA'}</span>
              </button>
            )}

            {twoFaEnabled && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setRegenError(null);
                    setRegenPassword('');
                    setIsRegenOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-crm-border dark:border-[#23284B] text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] hover:bg-slate-50 dark:hover:bg-[#1A1F3E] transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>New Backup Codes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDisableError(null);
                    setDisableForm({ password: '', code: '' });
                    setIsDisable2FaOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-xs font-semibold hover:bg-rose-100 transition-colors"
                >
                  <span>Disable 2FA</span>
                </button>
              </div>
            )}
          </div>

          {/* 2FA Setup Wizard */}
          {setupData && (
            <div className="mt-5 pt-5 border-t border-crm-border dark:border-[#23284B] grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="flex flex-col items-center p-4 rounded-xl bg-slate-50 dark:bg-[#171B36] border border-crm-border dark:border-[#23284B]">
                <img
                  src={setupData.qrDataUrl}
                  alt="2FA QR Code"
                  className="w-44 h-44 rounded-lg bg-white p-2 shadow-xs"
                />
                <p className="text-[11px] text-crm-slate dark:text-[#9DA3BF] mt-3 text-center">
                  Scan this QR code with your authenticator app, or enter the secret key manually:
                </p>
                <div className="mt-2 flex items-center gap-1.5 bg-white dark:bg-[#12152B] border border-crm-border dark:border-[#23284B] rounded-lg px-2.5 py-1.5">
                  <code className="text-[11px] font-mono font-bold text-crm-navy dark:text-[#F3F4F8] tracking-wider">
                    {setupData.secret}
                  </code>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(setupData.secret);
                      setCopiedSecret(true);
                      setTimeout(() => setCopiedSecret(false), 1800);
                    }}
                    className="p-1 text-crm-primary hover:bg-slate-100 dark:hover:bg-[#1E2347] rounded"
                    title="Copy secret key"
                  >
                    {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <form onSubmit={handleConfirm2Fa} className="space-y-4">
                <div>
                  <h4 className="text-sm font-bold text-crm-navy dark:text-[#F3F4F8]">
                    Verify Authenticator Code
                  </h4>
                  <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mt-0.5">
                    Enter the 6-digit code shown in your authenticator app to activate Two-Step Verification.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
                    6-Digit Verification Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    placeholder="000000"
                    value={setupCode}
                    onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3.5 py-2.5 text-base font-mono tracking-[0.35em] text-center border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
                  />
                </div>
                {setupError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{setupError}</p>}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={setupLoading || setupCode.length !== 6}
                    className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                  >
                    {setupLoading ? 'Verifying...' : 'Verify & Enable 2FA'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSetupData(null);
                      setSetupCode('');
                      setSetupError(null);
                    }}
                    className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Backup Codes Display */}
          {backupCodes && backupCodes.length > 0 && (
            <div className="mt-5 p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300">
                  Save Your Single-Use Backup Recovery Codes
                </h4>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(backupCodes.join('\n'));
                    setCopiedBackup(true);
                    setTimeout(() => setCopiedBackup(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-[#171B36] border border-amber-300 dark:border-amber-700 text-[11px] font-semibold text-amber-900 dark:text-amber-200"
                >
                  {copiedBackup ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedBackup ? 'Copied' : 'Copy All'}</span>
                </button>
              </div>
              <p className="text-[11px] text-amber-800 dark:text-amber-200/80 mb-3">
                Store these codes securely. If you lose your authenticator device, each code can be used once to sign in.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {backupCodes.map((code) => (
                  <div
                    key={code}
                    className="px-2.5 py-1.5 rounded-md bg-white dark:bg-[#12152B] border border-amber-200 dark:border-amber-800/60 font-mono text-xs font-bold text-center text-crm-navy dark:text-[#F3F4F8]"
                  >
                    {code}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Change Password Card */}
      <div className="bg-white dark:bg-[#12152B] rounded-xl border border-crm-border dark:border-[#23284B] p-5 sm:p-6 shadow-crm">
        <h3 className="text-base font-bold text-crm-navy dark:text-[#F3F4F8] mb-1 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-crm-primary" />
          <span>Change Password</span>
        </h3>
        <p className="text-xs text-crm-slate dark:text-[#9DA3BF] mb-4">
          Update your account password (minimum 8 characters).
        </p>
        <form onSubmit={handleChangePassword} className="space-y-3 max-w-md">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={pwForm.current}
              onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={pwForm.next}
              onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={pwForm.confirm}
              onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          {pwError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{pwError}</p>}
          <button
            type="submit"
            disabled={pwSaving}
            className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg disabled:opacity-60"
          >
            {pwSaving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Disable 2FA Dialog */}
      <FormDialog
        isOpen={isDisable2FaOpen}
        onClose={() => setIsDisable2FaOpen(false)}
        title="Disable Two-Step Verification"
        subtitle="Verify your password and authenticator code to turn off 2FA"
      >
        <form onSubmit={handleDisable2Fa} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Account Password
            </label>
            <input
              type="password"
              required
              value={disableForm.password}
              onChange={(e) => setDisableForm({ ...disableForm, password: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Authenticator Code (or Backup Code)
            </label>
            <input
              type="text"
              required
              placeholder="123456 or ABCD-1234"
              value={disableForm.code}
              onChange={(e) => setDisableForm({ ...disableForm, code: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          {disableError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{disableError}</p>}
          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsDisable2FaOpen(false)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={disableLoading}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg disabled:opacity-60"
            >
              {disableLoading ? 'Disabling...' : 'Disable 2FA'}
            </button>
          </div>
        </form>
      </FormDialog>

      {/* Regenerate Backup Codes Dialog */}
      <FormDialog
        isOpen={isRegenOpen}
        onClose={() => setIsRegenOpen(false)}
        title="Regenerate Backup Codes"
        subtitle="Your previous unused backup codes will be invalidated"
      >
        <form onSubmit={handleRegenerateBackup} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-crm-navy dark:text-[#F3F4F8] mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              required
              value={regenPassword}
              onChange={(e) => setRegenPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-crm-border dark:border-[#23284B] rounded-lg bg-white dark:bg-[#171B36] text-[#17182D] dark:text-[#F3F4F8]"
            />
          </div>
          {regenError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{regenError}</p>}
          <div className="pt-3 border-t border-crm-border dark:border-[#23284B] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsRegenOpen(false)}
              className="px-4 py-2 border border-crm-border dark:border-[#23284B] text-xs font-semibold rounded-lg text-crm-slate dark:text-[#9DA3BF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={regenLoading}
              className="px-4 py-2 bg-crm-primary hover:bg-crm-primaryHover text-white text-xs font-semibold rounded-lg disabled:opacity-60"
            >
              {regenLoading ? 'Generating...' : 'Generate New Codes'}
            </button>
          </div>
        </form>
      </FormDialog>
    </div>
  );
};
