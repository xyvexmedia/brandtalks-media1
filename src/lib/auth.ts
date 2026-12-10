import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import type { Role } from '@/types/crm';

export const SESSION_COOKIE_NAME = 'crm_session';

/**
 * Secure cookies only travel over HTTPS. While the CRM runs on plain HTTP,
 * set COOKIE_SECURE="false" in .env or browsers drop the login cookie.
 */
export function shouldUseSecureCookies(): boolean {
  const flag = process.env.COOKIE_SECURE?.trim().toLowerCase();
  if (flag === 'false') return false;
  if (flag === 'true') return true;
  return process.env.NODE_ENV === 'production';
}
const BCRYPT_COST = 12;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface SafeStaff {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: Role;
  status: 'Active' | 'Inactive';
  avatarBg: string;
  avatarUrl: string | null;
  phone: string | null;
  jobTitle: string | null;
  bio: string | null;
  twoFactorEnabled: boolean;
  lastLoginAt: Date | null;
}

export interface AuthSession {
  sessionId: string;
  realUser: SafeStaff;
  effectiveUser: SafeStaff;
  isSwitched: boolean;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

export function toSafeStaff(staff: {
  id: string;
  name: string;
  initials: string;
  email: string | null;
  role: string;
  status: string;
  avatarBg: string;
  avatarUrl?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  bio?: string | null;
  twoFactorEnabled?: boolean;
  lastLoginAt: Date | null;
}): SafeStaff {
  return {
    id: staff.id,
    name: staff.name,
    initials: staff.initials,
    email: staff.email ?? '',
    role: (staff.role === 'Admin' ? 'Admin' : 'Staff') as Role,
    status: (staff.status === 'Inactive' ? 'Inactive' : 'Active') as 'Active' | 'Inactive',
    avatarBg: staff.avatarBg,
    avatarUrl: staff.avatarUrl ?? null,
    phone: staff.phone ?? null,
    jobTitle: staff.jobTitle ?? null,
    bio: staff.bio ?? null,
    twoFactorEnabled: Boolean(staff.twoFactorEnabled),
    lastLoginAt: staff.lastLoginAt ?? null,
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(staffId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      token,
      staffId,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: shouldUseSecureCookies(),
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });

  return token;
}

export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: {
      staff: {
        select: {
          id: true,
          name: true,
          initials: true,
          email: true,
          role: true,
          status: true,
          avatarBg: true,
          avatarUrl: true,
          phone: true,
          jobTitle: true,
          bio: true,
          twoFactorEnabled: true,
          lastLoginAt: true,
        },
      },
    },
  });

  if (!session) return null;

  if (session.expiresAt <= new Date()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  if (!session.staff || session.staff.status !== 'Active') {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  const realUser = toSafeStaff(session.staff);
  let effectiveUser = realUser;

  if (session.actingAsStaffId && realUser.role === 'Admin') {
    const target = await prisma.staff.findUnique({
      where: { id: session.actingAsStaffId },
      select: {
        id: true,
        name: true,
        initials: true,
        email: true,
        role: true,
        status: true,
        avatarBg: true,
        avatarUrl: true,
        phone: true,
        jobTitle: true,
        bio: true,
        twoFactorEnabled: true,
        lastLoginAt: true,
      },
    });
    if (target && target.status === 'Active') {
      effectiveUser = toSafeStaff(target);
    }
  }

  return {
    sessionId: session.id,
    realUser,
    effectiveUser,
    isSwitched: effectiveUser.id !== realUser.id,
  };
}

export async function requireUser(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    throw new AuthError('Unauthorized', 401);
  }
  return session;
}

export async function requireAdmin(): Promise<AuthSession> {
  const session = await requireUser();
  if (session.effectiveUser.role !== 'Admin') {
    throw new AuthError('Forbidden', 403);
  }
  return session;
}

export async function requireRealAdmin(): Promise<AuthSession> {
  const session = await requireUser();
  if (session.realUser.role !== 'Admin') {
    throw new AuthError('Forbidden', 403);
  }
  return session;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await prisma.session.deleteMany({ where: { token } }).catch(() => {});
  }

  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: shouldUseSecureCookies(),
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function logActivity(params: {
  realUserId: string;
  effectiveUserId: string;
  action: string;
  entity: string;
  entityId: string;
  details?: string;
}): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        realUserId: params.realUserId,
        effectiveUserId: params.effectiveUserId,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        details: params.details ?? null,
      },
    });
  } catch (err) {
    console.error('Failed to write ActivityLog:', err);
  }
}
