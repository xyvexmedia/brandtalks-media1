"use server";

import { headers } from 'next/headers';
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
} from '@/lib/auth';
import type { Role } from '@/types/crm';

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

const createStaffSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(254),
  role: z.enum(['Admin', 'Staff']),
  initialPassword: passwordSchema,
});

const updateStaffSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email().max(254).optional(),
  role: z.enum(['Admin', 'Staff']).optional(),
  status: z.enum(['Active', 'Inactive']).optional(),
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
        details: `Rate limit exceeded from IP ${ip}`,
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
        details: `Failed login for ${normalizedEmail} from IP ${ip}`,
      });
      return { success: false as const, error: 'Invalid email or password' };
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
      details: `Logged in from IP ${ip}`,
    });

    return {
      success: true as const,
      role: (staff.role === 'Admin' ? 'Admin' : 'Staff') as Role,
    };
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

    const normalizedEmail = parsed.data.email.toLowerCase();
    const existing = await prisma.staff.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      return { success: false as const, error: 'A staff member with this email already exists' };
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
      email?: string;
      role?: string;
      status?: string;
    } = {};

    if (parsed.data.name !== undefined) {
      updateData.name = parsed.data.name;
      updateData.initials = computeInitials(parsed.data.name);
    }
    if (parsed.data.email !== undefined) {
      const normalizedEmail = parsed.data.email.toLowerCase();
      const conflict = await prisma.staff.findFirst({
        where: { email: normalizedEmail, id: { not: id } },
        select: { id: true },
      });
      if (conflict) {
        return { success: false as const, error: 'Email is already in use by another staff member' };
      }
      updateData.email = normalizedEmail;
    }
    if (parsed.data.role !== undefined) {
      updateData.role = parsed.data.role;
    }
    if (parsed.data.status !== undefined) {
      updateData.status = parsed.data.status;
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
