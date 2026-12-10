"use server";

import crypto from 'crypto';
import { cookies, headers } from 'next/headers';
import QRCode from 'qrcode';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import {
  AuthError,
  createSession,
  destroySession,
  getSession,
  hashPassword,
  logActivity,
  requireAdmin,
  requireRealAdmin,
  requireUser,
  toSafeStaff,
  verifyPassword,
  shouldUseSecureCookies,
} from '@/lib/auth';
import {
  generateBackupCodes,
  generateOtpAuthUri,
  generateTotpSecret,
  hashBackupCode,
  verifyTotpToken,
} from '@/lib/totp';
import type { Role } from '@/types/crm';

const TWO_FA_CHALLENGE_COOKIE = 'crm_2fa_challenge';
const TWO_FA_CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-indigo-100 text-indigo-700',
  'bg-rose-100 text-rose-700',
];

function computeInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'ST'
  );
}

async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  }
  return h.get('x-real-ip')?.trim().slice(0, 64) || 'unknown';
}

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email or password').max(254),
  password: z.string().min(1, 'Invalid email or password').max(128),
});

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters');

const optionalStaffEmailSchema = z
  .string()
  .trim()
  .max(254)
  .refine((val) => val === '' || z.string().email().safeParse(val).success, {
    message: 'Valid email is required',
  })
  .optional()
  .nullable()
  .transform((val) => (val ? val.toLowerCase() : null));

const createStaffSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: optionalStaffEmailSchema,
  role: z.enum(['Admin', 'Staff']),
  initialPassword: passwordSchema,
});

const avatarUrlSchema = z
  .string()
  .max(600_000, 'Profile image is too large (max ~400KB)')
  .refine(
    (val) =>
      val.startsWith('data:image/png;base64,') ||
      val.startsWith('data:image/jpeg;base64,') ||
      val.startsWith('data:image/webp;base64,') ||
      val.startsWith('data:image/gif;base64,'),
    'Invalid image format'
  )
  .nullable()
  .optional();

const updateOwnProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: optionalStaffEmailSchema,
  phone: z.string().trim().max(40).nullable().optional(),
  jobTitle: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(400).nullable().optional(),
  avatarUrl: avatarUrlSchema,
  avatarBg: z.string().trim().max(80).optional(),
});

const updateStaffSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: optionalStaffEmailSchema,
  role: z.enum(['Admin', 'Staff']).optional(),
  status: z.enum(['Active', 'Inactive']).optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  jobTitle: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(400).nullable().optional(),
  avatarUrl: avatarUrlSchema,
  avatarBg: z.string().trim().max(80).optional(),
  resetTwoFactor: z.boolean().optional(),
});

function handleAuthError(err: unknown, fallback = 'Something went wrong') {
  if (err instanceof AuthError) {
    return { success: false as const, error: err.status === 401 ? 'Unauthorized' : 'Not authorized' };
  }
  console.error('Auth action error:', err);
  return { success: false as const, error: fallback };
}

export async function login(email: string, password: string) {
  try {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      return { success: false as const, error: 'Invalid email or password' };
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const ip = await getClientIp();
    const windowStart = new Date(Date.now() - 15 * 60 * 1000);

    const recentFailures = await prisma.loginAttempt.count({
      where: {
        email: normalizedEmail,
        ip,
        success: false,
        createdAt: { gte: windowStart },
      },
    });

    if (recentFailures >= 5) {
      await logActivity({
        realUserId: 'anonymous',
        effectiveUserId: 'anonymous',
        action: 'LOGIN_BLOCKED',
        entity: 'Staff',
        entityId: normalizedEmail,
        details: `Rate limit exceeded for ${normalizedEmail}`,
      });
      return {
        success: false as const,
        error: 'Too many failed login attempts. Please try again in 15 minutes.',
      };
    }

    const staff = await prisma.staff.findUnique({
      where: { email: normalizedEmail },
    });

    const isValid =
      staff &&
      staff.status === 'Active' &&
      staff.passwordHash &&
      (await verifyPassword(parsed.data.password, staff.passwordHash));

    if (!isValid || !staff) {
      await prisma.loginAttempt.create({
        data: { email: normalizedEmail, ip, success: false },
      });
      await logActivity({
        realUserId: staff?.id ?? 'anonymous',
        effectiveUserId: staff?.id ?? 'anonymous',
        action: 'LOGIN_FAILED',
        entity: 'Staff',
        entityId: staff?.id ?? normalizedEmail,
        details: `Failed login attempt for ${normalizedEmail}`,
      });
      return { success: false as const, error: 'Invalid email or password' };
    }

    if (staff.twoFactorEnabled && staff.twoFactorSecret) {
      // Clean up expired challenges for this user
      await prisma.twoFactorChallenge.deleteMany({
        where: {
          OR: [{ staffId: staff.id }, { expiresAt: { lte: new Date() } }],
        },
      });

      const challengeToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + TWO_FA_CHALLENGE_TTL_MS);

      await prisma.twoFactorChallenge.create({
        data: {
          token: challengeToken,
          staffId: staff.id,
          expiresAt,
        },
      });

      const cookieStore = await cookies();
      cookieStore.set(TWO_FA_CHALLENGE_COOKIE, challengeToken, {
        httpOnly: true,
        secure: shouldUseSecureCookies(),
        sameSite: 'lax',
        path: '/',
        expires: expiresAt,
      });

      return {
        success: true as const,
        requiresTwoFactor: true as const,
        email: staff.email,
      };
    }

    await prisma.loginAttempt.create({
      data: { email: normalizedEmail, ip, success: true },
    });

    await prisma.staff.update({
      where: { id: staff.id },
      data: { lastLoginAt: new Date() },
    });

    await createSession(staff.id);

    await logActivity({
      realUserId: staff.id,
      effectiveUserId: staff.id,
      action: 'LOGIN',
      entity: 'Staff',
      entityId: staff.id,
      details: `${staff.name} (${staff.role}) logged in`,
    });

    return {
      success: true as const,
      requiresTwoFactor: false as const,
      role: (staff.role === 'Admin' ? 'Admin' : 'Staff') as Role,
    };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function verifyTwoFactorLogin(code: string) {
  try {
    const cleanedCode = (code || '').trim();
    if (!cleanedCode) {
      return { success: false as const, error: 'Verification code is required' };
    }

    const cookieStore = await cookies();
    const challengeToken = cookieStore.get(TWO_FA_CHALLENGE_COOKIE)?.value;
    if (!challengeToken) {
      return { success: false as const, error: 'Verification session expired. Please sign in again.' };
    }

    const challenge = await prisma.twoFactorChallenge.findUnique({
      where: { token: challengeToken },
      include: { staff: true },
    });

    if (!challenge || challenge.expiresAt <= new Date() || !challenge.staff || challenge.staff.status !== 'Active') {
      if (challenge) {
        await prisma.twoFactorChallenge.delete({ where: { id: challenge.id } }).catch(() => {});
      }
      cookieStore.delete(TWO_FA_CHALLENGE_COOKIE);
      return { success: false as const, error: 'Verification session expired. Please sign in again.' };
    }

    const staff = challenge.staff;
    const ip = await getClientIp();
    let verified = false;
    let usedBackupCode = false;
    let remainingBackupHashes: string[] | null = null;

    if (staff.twoFactorSecret && verifyTotpToken(staff.twoFactorSecret, cleanedCode)) {
      verified = true;
    } else if (staff.twoFactorBackupCodes) {
      try {
        const storedHashes: string[] = JSON.parse(staff.twoFactorBackupCodes);
        const candidateHash = hashBackupCode(cleanedCode);
        const matchIndex = storedHashes.findIndex((h) => h === candidateHash);
        if (matchIndex !== -1) {
          verified = true;
          usedBackupCode = true;
          remainingBackupHashes = storedHashes.filter((_, idx) => idx !== matchIndex);
        }
      } catch {
        // ignore malformed backup codes
      }
    }

    if (!verified) {
      await prisma.loginAttempt.create({
        data: { email: staff.email ?? staff.name, ip, success: false },
      });
      return { success: false as const, error: 'Invalid authentication or backup code' };
    }

    await prisma.twoFactorChallenge.delete({ where: { id: challenge.id } }).catch(() => {});
    cookieStore.delete(TWO_FA_CHALLENGE_COOKIE);

    await prisma.loginAttempt.create({
      data: { email: staff.email ?? staff.name, ip, success: true },
    });

    await prisma.staff.update({
      where: { id: staff.id },
      data: {
        lastLoginAt: new Date(),
        ...(usedBackupCode && remainingBackupHashes !== null
          ? { twoFactorBackupCodes: JSON.stringify(remainingBackupHashes) }
          : {}),
      },
    });

    await createSession(staff.id);

    await logActivity({
      realUserId: staff.id,
      effectiveUserId: staff.id,
      action: 'LOGIN_2FA',
      entity: 'Staff',
      entityId: staff.id,
      details: `${staff.name} (${staff.role}) logged in with 2FA${usedBackupCode ? ' (backup code)' : ''}`,
    });

    return {
      success: true as const,
      role: (staff.role === 'Admin' ? 'Admin' : 'Staff') as Role,
    };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function cancelTwoFactorLogin() {
  try {
    const cookieStore = await cookies();
    const challengeToken = cookieStore.get(TWO_FA_CHALLENGE_COOKIE)?.value;
    if (challengeToken) {
      await prisma.twoFactorChallenge.deleteMany({ where: { token: challengeToken } }).catch(() => {});
    }
    cookieStore.delete(TWO_FA_CHALLENGE_COOKIE);
    return { success: true as const };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function logout() {
  try {
    const session = await getSession();
    if (session) {
      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'LOGOUT',
        entity: 'Staff',
        entityId: session.realUser.id,
        details: `${session.realUser.name} logged out`,
      });
    }
    await destroySession();
    return { success: true as const };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function changeOwnPassword(currentPassword: string, newPassword: string) {
  try {
    const session = await requireUser();
    const parsedNew = passwordSchema.safeParse(newPassword);
    if (!parsedNew.success) {
      return {
        success: false as const,
        error: parsedNew.error.issues[0]?.message || 'Invalid password',
      };
    }

    if (!currentPassword || typeof currentPassword !== 'string') {
      return { success: false as const, error: 'Current password is required' };
    }

    const staff = await prisma.staff.findUnique({
      where: { id: session.realUser.id },
      select: { id: true, passwordHash: true },
    });

    if (!staff?.passwordHash || !(await verifyPassword(currentPassword, staff.passwordHash))) {
      return { success: false as const, error: 'Current password is incorrect' };
    }

    const nextHash = await hashPassword(parsedNew.data);
    await prisma.staff.update({
      where: { id: session.realUser.id },
      data: { passwordHash: nextHash },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CHANGE_PASSWORD',
      entity: 'Staff',
      entityId: session.realUser.id,
      details: `${session.realUser.name} changed their password`,
    });

    return { success: true as const };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function updateOwnProfile(input: {
  name: string;
  email: string;
  phone?: string | null;
  jobTitle?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  avatarBg?: string;
}) {
  try {
    const session = await requireUser();
    const parsed = updateOwnProfileSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false as const,
        error: parsed.error.issues[0]?.message || 'Invalid profile details',
      };
    }

    const targetId = session.effectiveUser.id;
    const normalizedEmail = parsed.data.email ?? null;
    if (normalizedEmail) {
      const conflict = await prisma.staff.findFirst({
        where: { email: normalizedEmail, id: { not: targetId } },
        select: { id: true },
      });
      if (conflict) {
        return { success: false as const, error: 'Email is already in use by another user' };
      }
    }

    const updated = await prisma.staff.update({
      where: { id: targetId },
      data: {
        name: parsed.data.name,
        initials: computeInitials(parsed.data.name),
        email: normalizedEmail,
        phone: parsed.data.phone || null,
        jobTitle: parsed.data.jobTitle || null,
        bio: parsed.data.bio || null,
        ...(parsed.data.avatarUrl !== undefined ? { avatarUrl: parsed.data.avatarUrl } : {}),
        ...(parsed.data.avatarBg ? { avatarBg: parsed.data.avatarBg } : {}),
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'UPDATE_PROFILE',
      entity: 'Staff',
      entityId: updated.id,
      details: `${updated.name} updated profile details`,
    });

    return { success: true as const, data: toSafeStaff(updated) };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function beginTwoFactorSetup() {
  try {
    const session = await requireUser();
    const user = session.realUser;
    const secret = generateTotpSecret();
    const otpAuthUri = generateOtpAuthUri({
      secret,
      accountEmail: user.email || user.name,
      issuer: 'Brandtalks Media CRM',
    });
    const qrDataUrl = await QRCode.toDataURL(otpAuthUri, {
      width: 220,
      margin: 2,
      color: { dark: '#0D102B', light: '#FFFFFF' },
    });

    return {
      success: true as const,
      secret,
      qrDataUrl,
      otpAuthUri,
    };
  } catch (err) {
    return handleAuthError(err, 'Failed to initialize two-step verification');
  }
}

export async function confirmTwoFactorSetup(secret: string, code: string) {
  try {
    const session = await requireUser();
    if (!secret || typeof secret !== 'string' || !code || typeof code !== 'string') {
      return { success: false as const, error: 'Secret and verification code are required' };
    }

    if (!verifyTotpToken(secret, code)) {
      return { success: false as const, error: 'Invalid 6-digit verification code. Please try again.' };
    }

    const backupCodes = generateBackupCodes(8);
    const hashedBackupCodes = backupCodes.map(hashBackupCode);

    await prisma.staff.update({
      where: { id: session.realUser.id },
      data: {
        twoFactorEnabled: true,
        twoFactorSecret: secret,
        twoFactorBackupCodes: JSON.stringify(hashedBackupCodes),
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'ENABLE_2FA',
      entity: 'Staff',
      entityId: session.realUser.id,
      details: `${session.realUser.name} enabled Two-Step Verification`,
    });

    return { success: true as const, backupCodes };
  } catch (err) {
    return handleAuthError(err, 'Failed to enable two-step verification');
  }
}

export async function disableTwoFactor(password: string, code?: string) {
  try {
    const session = await requireUser();
    if (!password) {
      return { success: false as const, error: 'Password is required' };
    }

    const staff = await prisma.staff.findUnique({
      where: { id: session.realUser.id },
      select: {
        id: true,
        passwordHash: true,
        twoFactorEnabled: true,
        twoFactorSecret: true,
        twoFactorBackupCodes: true,
      },
    });

    if (!staff?.passwordHash || !(await verifyPassword(password, staff.passwordHash))) {
      return { success: false as const, error: 'Password is incorrect' };
    }

    if (staff.twoFactorEnabled && staff.twoFactorSecret) {
      const cleaned = (code || '').trim();
      let codeValid = verifyTotpToken(staff.twoFactorSecret, cleaned);
      if (!codeValid && staff.twoFactorBackupCodes && cleaned) {
        try {
          const hashes: string[] = JSON.parse(staff.twoFactorBackupCodes);
          codeValid = hashes.includes(hashBackupCode(cleaned));
        } catch {
          codeValid = false;
        }
      }
      if (!codeValid) {
        return { success: false as const, error: 'Enter a valid 6-digit authenticator or backup code' };
      }
    }

    await prisma.staff.update({
      where: { id: session.realUser.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'DISABLE_2FA',
      entity: 'Staff',
      entityId: session.realUser.id,
      details: `${session.realUser.name} disabled Two-Step Verification`,
    });

    return { success: true as const };
  } catch (err) {
    return handleAuthError(err, 'Failed to disable two-step verification');
  }
}

export async function regenerateBackupCodes(password: string) {
  try {
    const session = await requireUser();
    const staff = await prisma.staff.findUnique({
      where: { id: session.realUser.id },
      select: { id: true, passwordHash: true, twoFactorEnabled: true },
    });

    if (!staff?.twoFactorEnabled) {
      return { success: false as const, error: 'Two-Step Verification is not enabled' };
    }
    if (!staff.passwordHash || !(await verifyPassword(password, staff.passwordHash))) {
      return { success: false as const, error: 'Password is incorrect' };
    }

    const backupCodes = generateBackupCodes(8);
    await prisma.staff.update({
      where: { id: session.realUser.id },
      data: { twoFactorBackupCodes: JSON.stringify(backupCodes.map(hashBackupCode)) },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'REGENERATE_2FA_BACKUP',
      entity: 'Staff',
      entityId: session.realUser.id,
      details: `${session.realUser.name} regenerated 2FA backup codes`,
    });

    return { success: true as const, backupCodes };
  } catch (err) {
    return handleAuthError(err, 'Failed to regenerate backup codes');
  }
}

export async function adminCreateStaff(input: {
  name: string;
  email: string;
  role: Role;
  initialPassword: string;
}) {
  try {
    const session = await requireAdmin();
    const parsed = createStaffSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false as const,
        error: parsed.error.issues[0]?.message || 'Invalid staff details',
      };
    }

    const normalizedEmail = parsed.data.email ?? null;
    if (normalizedEmail) {
      const existing = await prisma.staff.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (existing) {
        return { success: false as const, error: 'A staff member with this email already exists' };
      }
    }

    const count = await prisma.staff.count();
    const passwordHash = await hashPassword(parsed.data.initialPassword);

    const created = await prisma.staff.create({
      data: {
        name: parsed.data.name,
        initials: computeInitials(parsed.data.name),
        email: normalizedEmail,
        role: parsed.data.role,
        status: 'Active',
        avatarBg: AVATAR_COLORS[count % AVATAR_COLORS.length],
        passwordHash,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE_STAFF',
      entity: 'Staff',
      entityId: created.id,
      details: `Created ${created.role} ${created.name} (${created.email})`,
    });

    return { success: true as const, data: toSafeStaff(created) };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function adminUpdateStaff(
  id: string,
  fields: {
    name?: string;
    email?: string;
    role?: Role;
    status?: 'Active' | 'Inactive';
    phone?: string | null;
    jobTitle?: string | null;
    bio?: string | null;
    avatarUrl?: string | null;
    avatarBg?: string;
    resetTwoFactor?: boolean;
  }
) {
  try {
    const session = await requireAdmin();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid staff ID' };
    }

    const parsed = updateStaffSchema.safeParse(fields);
    if (!parsed.success) {
      return {
        success: false as const,
        error: parsed.error.issues[0]?.message || 'Invalid staff details',
      };
    }

    const target = await prisma.staff.findUnique({ where: { id } });
    if (!target) {
      return { success: false as const, error: 'Staff member not found' };
    }

    const demotingOrDeactivatingAdmin =
      target.role === 'Admin' &&
      target.status === 'Active' &&
      (parsed.data.role === 'Staff' || parsed.data.status === 'Inactive');

    if (demotingOrDeactivatingAdmin) {
      const otherActiveAdmins = await prisma.staff.count({
        where: {
          role: 'Admin',
          status: 'Active',
          id: { not: id },
        },
      });
      if (otherActiveAdmins === 0) {
        return {
          success: false as const,
          error: 'Cannot deactivate or demote the last active Admin',
        };
      }
    }

    const updateData: {
      name?: string;
      initials?: string;
      email?: string | null;
      role?: string;
      status?: string;
      phone?: string | null;
      jobTitle?: string | null;
      bio?: string | null;
      avatarUrl?: string | null;
      avatarBg?: string;
      twoFactorEnabled?: boolean;
      twoFactorSecret?: string | null;
      twoFactorBackupCodes?: string | null;
    } = {};

    if (parsed.data.name !== undefined) {
      updateData.name = parsed.data.name;
      updateData.initials = computeInitials(parsed.data.name);
    }
    if (parsed.data.email !== undefined) {
      const normalizedEmail = parsed.data.email ?? null;
      if (normalizedEmail) {
        const conflict = await prisma.staff.findFirst({
          where: { email: normalizedEmail, id: { not: id } },
          select: { id: true },
        });
        if (conflict) {
          return { success: false as const, error: 'Email is already in use by another staff member' };
        }
      }
      updateData.email = normalizedEmail;
    }
    if (parsed.data.role !== undefined) {
      updateData.role = parsed.data.role;
    }
    if (parsed.data.status !== undefined) {
      updateData.status = parsed.data.status;
    }
    if (parsed.data.phone !== undefined) {
      updateData.phone = parsed.data.phone || null;
    }
    if (parsed.data.jobTitle !== undefined) {
      updateData.jobTitle = parsed.data.jobTitle || null;
    }
    if (parsed.data.bio !== undefined) {
      updateData.bio = parsed.data.bio || null;
    }
    if (parsed.data.avatarUrl !== undefined) {
      updateData.avatarUrl = parsed.data.avatarUrl;
    }
    if (parsed.data.avatarBg !== undefined) {
      updateData.avatarBg = parsed.data.avatarBg;
    }
    if (parsed.data.resetTwoFactor) {
      updateData.twoFactorEnabled = false;
      updateData.twoFactorSecret = null;
      updateData.twoFactorBackupCodes = null;
    }

    const updated = await prisma.staff.update({
      where: { id },
      data: updateData,
    });

    if (parsed.data.status === 'Inactive') {
      await prisma.session.deleteMany({
        where: {
          OR: [{ staffId: id }, { actingAsStaffId: id }],
        },
      });
    }

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'UPDATE_STAFF',
      entity: 'Staff',
      entityId: updated.id,
      details: `Updated ${updated.name} (${Object.keys(updateData).join(', ')})`,
    });

    return { success: true as const, data: toSafeStaff(updated) };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function adminResetStaffPassword(staffId: string, newPassword: string) {
  try {
    const session = await requireAdmin();
    if (!staffId || typeof staffId !== 'string') {
      return { success: false as const, error: 'Invalid staff ID' };
    }

    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) {
      return {
        success: false as const,
        error: parsed.error.issues[0]?.message || 'Invalid password',
      };
    }

    const target = await prisma.staff.findUnique({ where: { id: staffId } });
    if (!target) {
      return { success: false as const, error: 'Staff member not found' };
    }

    const passwordHash = await hashPassword(parsed.data);
    await prisma.staff.update({
      where: { id: staffId },
      data: { passwordHash },
    });

    await prisma.session.deleteMany({ where: { staffId } });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'RESET_PASSWORD',
      entity: 'Staff',
      entityId: staffId,
      details: `Reset password for ${target.name}`,
    });

    return { success: true as const };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function adminSetStaffStatus(staffId: string, status: 'Active' | 'Inactive') {
  return adminUpdateStaff(staffId, { status });
}

export async function switchToStaff(staffId: string) {
  try {
    const session = await requireRealAdmin();
    if (!staffId || typeof staffId !== 'string') {
      return { success: false as const, error: 'Invalid staff ID' };
    }

    const target = await prisma.staff.findUnique({
      where: { id: staffId },
      select: { id: true, name: true, role: true, status: true },
    });

    if (!target || target.status !== 'Active') {
      return { success: false as const, error: 'Target staff account is not active' };
    }

    if (target.role === 'Admin') {
      await prisma.session.update({
        where: { id: session.sessionId },
        data: { actingAsStaffId: null },
      });

      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.realUser.id,
        action: 'SWITCH_ACCOUNT',
        entity: 'Staff',
        entityId: target.id,
        details: `${session.realUser.name} switched to Admin view`,
      });

      return { success: true as const, redirectTo: '/dashboard' };
    }

    await prisma.session.update({
      where: { id: session.sessionId },
      data: { actingAsStaffId: target.id },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: target.id,
      action: 'SWITCH_ACCOUNT',
      entity: 'Staff',
      entityId: target.id,
      details: `${session.realUser.name} switched into ${target.name}'s account`,
    });

    return { success: true as const, redirectTo: '/staff/dashboard' };
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function switchBackToAdmin() {
  try {
    const session = await requireRealAdmin();

    await prisma.session.update({
      where: { id: session.sessionId },
      data: { actingAsStaffId: null },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.realUser.id,
      action: 'SWITCH_BACK_TO_ADMIN',
      entity: 'Staff',
      entityId: session.realUser.id,
      details: `${session.realUser.name} switched back to Admin from ${session.effectiveUser.name}`,
    });

    return { success: true as const, redirectTo: '/dashboard' };
  } catch (err) {
    return handleAuthError(err);
  }
}
