"use server";

import { prisma } from '@/lib/prisma';
import {
  AuthError,
  logActivity,
  requireAdmin,
  requireRealAdmin,
  requireUser,
  verifyPassword,
  type AuthSession,
} from '@/lib/auth';
import {
  clientActivityInputSchema,
  clientInputSchema,
  companySettingsInputSchema,
  leadFollowUpInputSchema,
  leadInputSchema,
  leadNoteInputSchema,
  meetingInputSchema,
  paymentInputSchema,
  projectInputSchema,
  taskInputSchema,
} from '@/lib/validation';
import type {
  Client,
  Lead,
  Meeting,
  NotificationItem,
  Payment,
  Project,
  Role,
  Staff,
  Task,
} from '@/types/crm';

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-indigo-100 text-indigo-700',
  'bg-rose-100 text-rose-700',
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" (already validated) -> Date at UTC midnight */
function toDueDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Stored due date -> "YYYY-MM-DD" for the UI ('' when missing). */
function fromDueDate(value: Date | null | undefined, legacy?: string | null): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  return legacy || '';
}

type PaymentRow = {
  id: string;
  invoiceNumber: string;
  company: string;
  serviceCategory: string;
  amount: number;
  status: string;
  date: string;
  dueDate: Date | null;
  legacyDueDate: string | null;
  clientId: string | null;
  assignedStaffId: string;
};

function toPayment(p: PaymentRow): Payment {
  return {
    id: p.id,
    invoiceNumber: p.invoiceNumber,
    company: p.company,
    serviceCategory: p.serviceCategory,
    amount: p.amount,
    status: p.status as Payment['status'],
    date: p.date,
    dueDate: fromDueDate(p.dueDate, p.legacyDueDate),
    clientId: p.clientId,
    assignedStaffId: p.assignedStaffId,
  };
}

type TaskRow = {
  id: string;
  title: string;
  description: string;
  relatedType: string;
  relatedName: string;
  relatedId: string;
  assignedStaffId: string;
  dueDate: Date | null;
  legacyDueDate: string | null;
  priority: string;
  status: string;
};

function toTask(t: TaskRow): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    relatedTo: {
      type: t.relatedType as 'Lead' | 'Client',
      name: t.relatedName,
      id: t.relatedId,
    },
    assignedStaffId: t.assignedStaffId,
    dueDate: fromDueDate(t.dueDate, t.legacyDueDate),
    priority: t.priority as Task['priority'],
    status: t.status as Task['status'],
  };
}

function formatAuthor(session: AuthSession): string {
  if (session.isSwitched) {
    return `${session.effectiveUser.name} (by Admin ${session.realUser.name})`;
  }
  return session.effectiveUser.name;
}

function formatDetails(session: AuthSession, actionText: string): string {
  if (session.isSwitched) {
    return `${session.realUser.name} (as ${session.effectiveUser.name}) ${actionText}`;
  }
  return `${session.effectiveUser.name} ${actionText}`;
}

function handleActionError(err: unknown) {
  if (err instanceof AuthError) {
    return {
      success: false as const,
      error: err.status === 401 ? 'Unauthorized' : 'Not authorized',
    };
  }
  console.error('CRM action error:', err);
  return { success: false as const, error: 'Something went wrong' };
}

async function generateNextInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const existing = await prisma.payment.findMany({
    where: { invoiceNumber: { startsWith: prefix } },
    select: { invoiceNumber: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    const suffix = row.invoiceNumber.slice(prefix.length);
    const num = parseInt(suffix, 10);
    if (!Number.isNaN(num) && num > maxSeq) {
      maxSeq = num;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export async function getCrmData() {
  try {
    const session = await requireUser();
    const isAdmin = session.effectiveUser.role === 'Admin';
    const staffFilter = isAdmin ? {} : { assignedStaffId: session.effectiveUser.id };

    const [
      staffRows,
      leads,
      clients,
      payments,
      tasks,
      meetings,
      projects,
      notifications,
      settings,
    ] = await Promise.all([
      prisma.staff.findMany({
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          name: true,
          initials: true,
          email: isAdmin,
          role: true,
          status: true,
          avatarBg: true,
          avatarUrl: true,
          phone: isAdmin,
          jobTitle: true,
          bio: isAdmin,
          twoFactorEnabled: isAdmin,
          lastLoginAt: isAdmin,
        },
      }),
      prisma.lead.findMany({
        where: staffFilter,
        include: { notes: true, followUps: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.client.findMany({
        where: staffFilter,
        include: { activities: true },
        orderBy: { createdAt: 'desc' },
      }),
      isAdmin
        ? prisma.payment.findMany({ orderBy: { createdAt: 'desc' } })
        : prisma.client
            .findMany({ where: staffFilter, select: { id: true, name: true, company: true } })
            .then((myClients) => {
              const ids = myClients.map((c) => c.id);
              const names = Array.from(
                new Set(myClients.flatMap((c) => [c.name, c.company]).filter((n) => n && n.trim()))
              );
              return prisma.payment.findMany({
                where: {
                  OR: [
                    { assignedStaffId: session.effectiveUser.id },
                    { clientId: { in: ids } },
                    { clientId: null, company: { in: names } },
                  ],
                },
                orderBy: { createdAt: 'desc' },
              });
            }),
      prisma.task.findMany({
        where: staffFilter,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.meeting.findMany({
        where: staffFilter,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.project.findMany({
        where: staffFilter,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notificationItem.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      isAdmin ? prisma.companySettings.findFirst({ where: { id: 'default' } }) : Promise.resolve(null),
    ]);

    const staffList: Staff[] = staffRows.map((s) => ({
      id: s.id,
      name: s.name,
      initials: s.initials,
      email: isAdmin && 'email' in s && typeof s.email === 'string' ? s.email : '',
      role: (s.role === 'Admin' ? 'Admin' : 'Staff') as Role,
      status: (s.status === 'Inactive' ? 'Inactive' : 'Active') as 'Active' | 'Inactive',
      avatarBg: s.avatarBg,
      avatarUrl: s.avatarUrl ?? null,
      phone: isAdmin && 'phone' in s ? (s.phone ?? null) : null,
      jobTitle: s.jobTitle ?? null,
      bio: isAdmin && 'bio' in s ? (s.bio ?? null) : null,
      twoFactorEnabled: isAdmin && 'twoFactorEnabled' in s ? Boolean(s.twoFactorEnabled) : false,
      lastLoginAt: isAdmin && 'lastLoginAt' in s ? s.lastLoginAt : null,
    }));

    const formattedTasks: Task[] = tasks.map(toTask);

    return {
      success: true as const,
      data: {
        staffList,
        leads: leads as Lead[],
        clients: clients as Client[],
        payments: payments.map(toPayment),
        tasks: formattedTasks,
        meetings: meetings as Meeting[],
        projects: projects as Project[],
        notifications: notifications as NotificationItem[],
        companySettings: settings
          ? {
              companyName: settings.companyName,
              email: settings.email,
              phone: settings.phone,
              address: settings.address,
            }
          : undefined,
      },
    };
  } catch (err) {
    return handleActionError(err);
  }
}

// Leads
export async function createOrUpdateLead(input: unknown) {
  try {
    const session = await requireUser();
    const parsed = leadInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid lead input' };
    }

    const data = parsed.data;
    const isAdmin = session.effectiveUser.role === 'Admin';

    if (data.id) {
      const existing = await prisma.lead.findUnique({ where: { id: data.id } });
      if (!existing) {
        return { success: false as const, error: 'Lead not found' };
      }
      if (!isAdmin && existing.assignedStaffId !== session.effectiveUser.id) {
        return { success: false as const, error: 'Not authorized' };
      }

      const assignedStaffId = isAdmin
        ? data.assignedStaffId || existing.assignedStaffId
        : existing.assignedStaffId;

      const updated = await prisma.lead.update({
        where: { id: data.id },
        data: {
          name: data.name,
          initials: computeInitials(data.name),
          avatarBg: getAvatarColor(data.name),
          company: data.company,
          email: data.email,
          phone: data.phone,
          status: data.status,
          assignedStaffId,
          date: data.date || existing.date,
          value: data.value,
          source: data.source,
        },
        include: { notes: true, followUps: true },
      });

      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'UPDATE',
        entity: 'Lead',
        entityId: updated.id,
        details: formatDetails(session, `updated lead ${updated.name}`),
      });

      return { success: true as const, data: updated as Lead };
    }

    const assignedStaffId = isAdmin
      ? data.assignedStaffId || session.effectiveUser.id
      : session.effectiveUser.id;

    const created = await prisma.lead.create({
      data: {
        name: data.name,
        initials: computeInitials(data.name),
        avatarBg: getAvatarColor(data.name),
        company: data.company,
        email: data.email,
        phone: data.phone,
        status: data.status,
        assignedStaffId,
        date: data.date || todayIsoDate(),
        value: data.value,
        source: data.source,
      },
      include: { notes: true, followUps: true },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'Lead',
      entityId: created.id,
      details: formatDetails(session, `created lead ${created.name}`),
    });

    return { success: true as const, data: created as Lead };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteLeadAction(id: string) {
  try {
    const session = await requireAdmin();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid lead ID' };
    }

    const existing = await prisma.lead.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!existing) {
      return { success: false as const, error: 'Lead not found' };
    }

    await prisma.lead.delete({ where: { id } });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'DELETE',
      entity: 'Lead',
      entityId: id,
      details: formatDetails(session, `deleted lead ${existing.name}`),
    });

    return { success: true as const };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function addLeadNoteAction(leadId: string, content: string) {
  try {
    const session = await requireUser();
    const parsed = leadNoteInputSchema.safeParse({ leadId, content });
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid note' };
    }

    const lead = await prisma.lead.findUnique({
      where: { id: parsed.data.leadId },
      select: { id: true, name: true, assignedStaffId: true },
    });
    if (!lead) {
      return { success: false as const, error: 'Lead not found' };
    }
    if (session.effectiveUser.role !== 'Admin' && lead.assignedStaffId !== session.effectiveUser.id) {
      return { success: false as const, error: 'Not authorized' };
    }

    const created = await prisma.leadNote.create({
      data: {
        leadId: lead.id,
        author: formatAuthor(session),
        date: todayIsoDate(),
        content: parsed.data.content,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'LeadNote',
      entityId: created.id,
      details: formatDetails(session, `added a note on lead ${lead.name}`),
    });

    return { success: true as const, data: created };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function addLeadFollowUpAction(leadId: string, title: string, dueDate: string) {
  try {
    const session = await requireUser();
    const parsed = leadFollowUpInputSchema.safeParse({ leadId, title, dueDate });
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid follow-up' };
    }

    const lead = await prisma.lead.findUnique({
      where: { id: parsed.data.leadId },
      select: { id: true, name: true, assignedStaffId: true },
    });
    if (!lead) {
      return { success: false as const, error: 'Lead not found' };
    }
    if (session.effectiveUser.role !== 'Admin' && lead.assignedStaffId !== session.effectiveUser.id) {
      return { success: false as const, error: 'Not authorized' };
    }

    const created = await prisma.leadFollowUp.create({
      data: {
        leadId: lead.id,
        title: parsed.data.title,
        dueDate: parsed.data.dueDate,
        completed: false,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'LeadFollowUp',
      entityId: created.id,
      details: formatDetails(session, `added follow-up "${created.title}" on lead ${lead.name}`),
    });

    return { success: true as const, data: created };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function toggleLeadFollowUpAction(followUpId: string, completed: boolean) {
  try {
    const session = await requireUser();
    if (!followUpId || typeof followUpId !== 'string' || typeof completed !== 'boolean') {
      return { success: false as const, error: 'Invalid follow-up update' };
    }

    const existing = await prisma.leadFollowUp.findUnique({
      where: { id: followUpId },
      include: { lead: { select: { id: true, name: true, assignedStaffId: true } } },
    });
    if (!existing) {
      return { success: false as const, error: 'Follow-up not found' };
    }
    if (
      session.effectiveUser.role !== 'Admin' &&
      existing.lead.assignedStaffId !== session.effectiveUser.id
    ) {
      return { success: false as const, error: 'Not authorized' };
    }

    const updated = await prisma.leadFollowUp.update({
      where: { id: followUpId },
      data: { completed },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'UPDATE',
      entity: 'LeadFollowUp',
      entityId: updated.id,
      details: formatDetails(
        session,
        `marked follow-up "${updated.title}" as ${completed ? 'completed' : 'pending'}`
      ),
    });

    return { success: true as const, data: updated };
  } catch (err) {
    return handleActionError(err);
  }
}

// Clients
export async function createOrUpdateClient(input: unknown) {
  try {
    const session = await requireUser();
    const parsed = clientInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid client input' };
    }

    const data = parsed.data;
    const isAdmin = session.effectiveUser.role === 'Admin';

    if (data.id) {
      const existing = await prisma.client.findUnique({ where: { id: data.id } });
      if (!existing) {
        return { success: false as const, error: 'Client not found' };
      }
      if (!isAdmin && existing.assignedStaffId !== session.effectiveUser.id) {
        return { success: false as const, error: 'Not authorized' };
      }

      const assignedStaffId = isAdmin
        ? data.assignedStaffId || existing.assignedStaffId
        : existing.assignedStaffId;

      const updated = await prisma.client.update({
        where: { id: data.id },
        data: {
          name: data.name,
          initials: computeInitials(data.name),
          avatarBg: getAvatarColor(data.name),
          email: data.email,
          phone: data.phone,
          company: data.company,
          status: data.status,
          assignedStaffId,
          joinedDate: data.joinedDate || existing.joinedDate,
          address: data.address,
          totalRevenue: data.totalRevenue,
          requirements: data.requirements ?? null,
          totalProjectAmount: data.totalProjectAmount ?? null,
          advanceAmount: data.advanceAmount ?? null,
          projectDueDate: data.projectDueDate ?? null,
        },
        include: { activities: true },
      });

      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'UPDATE',
        entity: 'Client',
        entityId: updated.id,
        details: formatDetails(session, `updated client ${updated.name}`),
      });

      return { success: true as const, data: updated as Client };
    }

    const assignedStaffId = isAdmin
      ? data.assignedStaffId || session.effectiveUser.id
      : session.effectiveUser.id;

    const created = await prisma.client.create({
      data: {
        name: data.name,
        initials: computeInitials(data.name),
        avatarBg: getAvatarColor(data.name),
        email: data.email,
        phone: data.phone,
        company: data.company,
        status: data.status,
        assignedStaffId,
        joinedDate: data.joinedDate || todayIsoDate(),
        address: data.address,
        totalRevenue: data.totalRevenue,
        requirements: data.requirements ?? null,
        totalProjectAmount: data.totalProjectAmount ?? null,
        advanceAmount: data.advanceAmount ?? null,
        projectDueDate: data.projectDueDate ?? null,
      },
      include: { activities: true },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'Client',
      entityId: created.id,
      details: formatDetails(session, `created client ${created.name}`),
    });

    return { success: true as const, data: created as Client };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteClientAction(id: string) {
  try {
    const session = await requireAdmin();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid client ID' };
    }

    const existing = await prisma.client.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!existing) {
      return { success: false as const, error: 'Client not found' };
    }

    await prisma.client.delete({ where: { id } });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'DELETE',
      entity: 'Client',
      entityId: id,
      details: formatDetails(session, `deleted client ${existing.name}`),
    });

    return { success: true as const };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function addClientActivityAction(
  clientId: string,
  activity: { type: 'call' | 'email' | 'meeting' | 'payment' | 'note'; title: string; description: string }
) {
  try {
    const session = await requireUser();
    const parsed = clientActivityInputSchema.safeParse({ clientId, ...activity });
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid activity' };
    }

    const client = await prisma.client.findUnique({
      where: { id: parsed.data.clientId },
      select: { id: true, name: true, assignedStaffId: true },
    });
    if (!client) {
      return { success: false as const, error: 'Client not found' };
    }
    if (session.effectiveUser.role !== 'Admin' && client.assignedStaffId !== session.effectiveUser.id) {
      return { success: false as const, error: 'Not authorized' };
    }

    const created = await prisma.clientActivity.create({
      data: {
        clientId: client.id,
        type: parsed.data.type,
        title: parsed.data.title,
        description: parsed.data.description,
        date: todayIsoDate(),
        user: formatAuthor(session),
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'ClientActivity',
      entityId: created.id,
      details: formatDetails(session, `logged activity "${created.title}" for client ${client.name}`),
    });

    return { success: true as const, data: created };
  } catch (err) {
    return handleActionError(err);
  }
}

// Payments
export async function createOrUpdatePayment(input: unknown) {
  try {
    const session = await requireUser();
    const parsed = paymentInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid payment input' };
    }

    const data = parsed.data;
    const isAdmin = session.effectiveUser.role === 'Admin';
    const me = session.effectiveUser.id;

    // Resolve the client this invoice belongs to (real clients only).
    let client: { id: string; name: string; company: string; assignedStaffId: string } | null = null;
    if (data.clientId) {
      client = await prisma.client.findUnique({
        where: { id: data.clientId },
        select: { id: true, name: true, company: true, assignedStaffId: true },
      });
      if (!client) {
        return { success: false as const, error: 'Selected client was not found' };
      }
      if (!isAdmin && client.assignedStaffId !== me) {
        return { success: false as const, error: 'Not authorized' };
      }
    }

    if (data.id) {
      const existing = await prisma.payment.findUnique({ where: { id: data.id } });
      if (!existing) {
        return { success: false as const, error: 'Payment not found' };
      }
      if (!isAdmin && existing.assignedStaffId !== me) {
        const owner = existing.clientId
          ? await prisma.client.findUnique({ where: { id: existing.clientId }, select: { assignedStaffId: true } })
          : null;
        if (owner?.assignedStaffId !== me) {
          return { success: false as const, error: 'Not authorized' };
        }
      }

      const clientId = client ? client.id : existing.clientId;
      const company = client ? client.company || client.name : data.company || existing.company;
      const assignedStaffId = isAdmin
        ? data.assignedStaffId || existing.assignedStaffId
        : existing.assignedStaffId;

      const updated = await prisma.payment.update({
        where: { id: data.id },
        data: {
          company,
          clientId,
          serviceCategory: data.serviceCategory,
          amount: data.amount,
          status: data.status,
          date: data.date || existing.date,
          dueDate: toDueDate(data.dueDate),
          assignedStaffId,
        },
      });

      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'UPDATE',
        entity: 'Payment',
        entityId: updated.id,
        details: formatDetails(session, `updated payment ${updated.invoiceNumber}`),
      });

      return { success: true as const, data: toPayment(updated) };
    }

    if (!isAdmin) {
      return { success: false as const, error: 'Not authorized' };
    }
    if (!client) {
      return { success: false as const, error: 'Select a client for this payment' };
    }

    const invoiceNumber = await generateNextInvoiceNumber();
    const created = await prisma.payment.create({
      data: {
        invoiceNumber,
        clientId: client.id,
        company: client.company || client.name,
        serviceCategory: data.serviceCategory,
        amount: data.amount,
        status: data.status,
        date: data.date || todayIsoDate(),
        dueDate: toDueDate(data.dueDate),
        assignedStaffId: data.assignedStaffId || client.assignedStaffId || me,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'Payment',
      entityId: created.id,
      details: formatDetails(session, `created invoice ${created.invoiceNumber}`),
    });

    return { success: true as const, data: toPayment(created) };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deletePaymentAction(id: string) {
  try {
    const session = await requireAdmin();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid payment ID' };
    }

    const existing = await prisma.payment.findUnique({ where: { id }, select: { id: true, invoiceNumber: true } });
    if (!existing) {
      return { success: false as const, error: 'Payment not found' };
    }

    await prisma.payment.delete({ where: { id } });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'DELETE',
      entity: 'Payment',
      entityId: id,
      details: formatDetails(session, `deleted payment ${existing.invoiceNumber}`),
    });

    return { success: true as const };
  } catch (err) {
    return handleActionError(err);
  }
}

// Tasks
export async function createOrUpdateTask(input: unknown) {
  try {
    const session = await requireUser();
    const parsed = taskInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid task input' };
    }

    const data = parsed.data;
    const isAdmin = session.effectiveUser.role === 'Admin';

    if (data.id) {
      const existing = await prisma.task.findUnique({ where: { id: data.id } });
      if (!existing) {
        return { success: false as const, error: 'Task not found' };
      }
      if (!isAdmin && existing.assignedStaffId !== session.effectiveUser.id) {
        return { success: false as const, error: 'Not authorized' };
      }

      const assignedStaffId = isAdmin
        ? data.assignedStaffId || existing.assignedStaffId
        : existing.assignedStaffId;

      const updated = await prisma.task.update({
        where: { id: data.id },
        data: {
          title: data.title,
          description: data.description,
          relatedType: data.relatedType,
          relatedName: data.relatedName,
          relatedId: data.relatedId,
          assignedStaffId,
          dueDate: toDueDate(data.dueDate),
          priority: data.priority,
          status: data.status,
        },
      });

      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'UPDATE',
        entity: 'Task',
        entityId: updated.id,
        details: formatDetails(session, `updated task "${updated.title}"`),
      });

      const formatted = toTask(updated);

      return { success: true as const, data: formatted };
    }

    const assignedStaffId = isAdmin
      ? data.assignedStaffId || session.effectiveUser.id
      : session.effectiveUser.id;

    const created = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        relatedType: data.relatedType,
        relatedName: data.relatedName,
        relatedId: data.relatedId,
        assignedStaffId,
        dueDate: toDueDate(data.dueDate),
        priority: data.priority,
        status: data.status,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'Task',
      entityId: created.id,
      details: formatDetails(session, `created task "${created.title}"`),
    });

    const formatted = toTask(created);

    return { success: true as const, data: formatted };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteTaskAction(id: string) {
  try {
    const session = await requireAdmin();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid task ID' };
    }

    const existing = await prisma.task.findUnique({ where: { id }, select: { id: true, title: true } });
    if (!existing) {
      return { success: false as const, error: 'Task not found' };
    }

    await prisma.task.delete({ where: { id } });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'DELETE',
      entity: 'Task',
      entityId: id,
      details: formatDetails(session, `deleted task "${existing.title}"`),
    });

    return { success: true as const };
  } catch (err) {
    return handleActionError(err);
  }
}

// Meetings
export async function createOrUpdateMeeting(input: unknown) {
  try {
    const session = await requireUser();
    const parsed = meetingInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid meeting input' };
    }

    const data = parsed.data;
    const isAdmin = session.effectiveUser.role === 'Admin';

    if (data.id) {
      const existing = await prisma.meeting.findUnique({ where: { id: data.id } });
      if (!existing) {
        return { success: false as const, error: 'Meeting not found' };
      }
      if (!isAdmin && existing.assignedStaffId !== session.effectiveUser.id) {
        return { success: false as const, error: 'Not authorized' };
      }

      const assignedStaffId = isAdmin
        ? data.assignedStaffId || existing.assignedStaffId
        : existing.assignedStaffId;

      const updated = await prisma.meeting.update({
        where: { id: data.id },
        data: {
          title: data.title,
          clientOrLeadName: data.clientOrLeadName,
          relatedType: data.relatedType,
          relatedId: data.relatedId,
          assignedStaffId,
          date: data.date,
          time: data.time,
          duration: data.duration,
          type: data.type,
          meetingLink: data.meetingLink || null,
          status: data.status,
        },
      });

      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'UPDATE',
        entity: 'Meeting',
        entityId: updated.id,
        details: formatDetails(session, `updated meeting "${updated.title}"`),
      });

      return { success: true as const, data: updated as Meeting };
    }

    const assignedStaffId = isAdmin
      ? data.assignedStaffId || session.effectiveUser.id
      : session.effectiveUser.id;

    const created = await prisma.meeting.create({
      data: {
        title: data.title,
        clientOrLeadName: data.clientOrLeadName,
        relatedType: data.relatedType,
        relatedId: data.relatedId,
        assignedStaffId,
        date: data.date,
        time: data.time,
        duration: data.duration,
        type: data.type,
        meetingLink: data.meetingLink || null,
        status: data.status,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'Meeting',
      entityId: created.id,
      details: formatDetails(session, `created meeting "${created.title}"`),
    });

    return { success: true as const, data: created as Meeting };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteMeetingAction(id: string) {
  try {
    const session = await requireAdmin();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid meeting ID' };
    }

    const existing = await prisma.meeting.findUnique({ where: { id }, select: { id: true, title: true } });
    if (!existing) {
      return { success: false as const, error: 'Meeting not found' };
    }

    await prisma.meeting.delete({ where: { id } });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'DELETE',
      entity: 'Meeting',
      entityId: id,
      details: formatDetails(session, `deleted meeting "${existing.title}"`),
    });

    return { success: true as const };
  } catch (err) {
    return handleActionError(err);
  }
}

// Projects
export async function createOrUpdateProject(input: unknown) {
  try {
    const session = await requireUser();
    const parsed = projectInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid project input' };
    }

    const data = parsed.data;
    const isAdmin = session.effectiveUser.role === 'Admin';

    if (data.id) {
      const existing = await prisma.project.findUnique({ where: { id: data.id } });
      if (!existing) {
        return { success: false as const, error: 'Project not found' };
      }
      if (!isAdmin && existing.assignedStaffId !== session.effectiveUser.id) {
        return { success: false as const, error: 'Not authorized' };
      }

      const assignedStaffId = isAdmin
        ? data.assignedStaffId || existing.assignedStaffId
        : existing.assignedStaffId;

      const updated = await prisma.project.update({
        where: { id: data.id },
        data: {
          name: data.name,
          clientName: data.clientName,
          clientId: data.clientId,
          assignedStaffId,
          value: data.value,
          status: data.status,
          startDate: data.startDate,
          closedDate: data.closedDate ?? null,
          category: data.category,
        },
      });

      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'UPDATE',
        entity: 'Project',
        entityId: updated.id,
        details: formatDetails(session, `updated project "${updated.name}"`),
      });

      return { success: true as const, data: updated as Project };
    }

    const assignedStaffId = isAdmin
      ? data.assignedStaffId || session.effectiveUser.id
      : session.effectiveUser.id;

    const created = await prisma.project.create({
      data: {
        name: data.name,
        clientName: data.clientName,
        clientId: data.clientId,
        assignedStaffId,
        value: data.value,
        status: data.status,
        startDate: data.startDate,
        closedDate: data.closedDate ?? null,
        category: data.category,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'CREATE',
      entity: 'Project',
      entityId: created.id,
      details: formatDetails(session, `created project "${created.name}"`),
    });

    return { success: true as const, data: created as Project };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteProjectAction(id: string) {
  try {
    const session = await requireAdmin();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid project ID' };
    }

    const existing = await prisma.project.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!existing) {
      return { success: false as const, error: 'Project not found' };
    }

    await prisma.project.delete({ where: { id } });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'DELETE',
      entity: 'Project',
      entityId: id,
      details: formatDetails(session, `deleted project "${existing.name}"`),
    });

    return { success: true as const };
  } catch (err) {
    return handleActionError(err);
  }
}

// Company Settings
export async function updateCompanySettingsAction(input: unknown) {
  try {
    const session = await requireAdmin();
    const parsed = companySettingsInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false as const, error: parsed.error.issues[0]?.message || 'Invalid company settings' };
    }

    const data = parsed.data;
    const result = await prisma.companySettings.upsert({
      where: { id: 'default' },
      update: {
        companyName: data.companyName,
        email: data.email,
        phone: data.phone,
        address: data.address,
      },
      create: {
        id: 'default',
        companyName: data.companyName,
        email: data.email,
        phone: data.phone,
        address: data.address,
      },
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: 'UPDATE',
      entity: 'CompanySettings',
      entityId: 'default',
      details: formatDetails(session, 'updated company settings'),
    });

    return { success: true as const, data: result };
  } catch (err) {
    return handleActionError(err);
  }
}

// Notifications
export async function markNotificationReadAction(id: string) {
  try {
    await requireUser();
    if (!id || typeof id !== 'string') {
      return { success: false as const, error: 'Invalid notification ID' };
    }
    const result = await prisma.notificationItem.update({
      where: { id },
      data: { read: true },
    });
    return { success: true as const, data: result };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function markAllNotificationsReadAction() {
  try {
    await requireUser();
    await prisma.notificationItem.updateMany({
      data: { read: true },
    });
    return { success: true as const };
  } catch (err) {
    return handleActionError(err);
  }
}

// Activity Logs (Admin only)
export async function getActivityLogsAction(staffIdFilter?: string) {
  try {
    await requireAdmin();
    const where =
      staffIdFilter && staffIdFilter !== 'ALL'
        ? {
            OR: [{ realUserId: staffIdFilter }, { effectiveUserId: staffIdFilter }],
          }
        : {};

    const [logs, activeSessionRows] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      prisma.session.findMany({
        where: { expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
        include: {
          staff: {
            select: {
              id: true,
              name: true,
              initials: true,
              role: true,
              status: true,
              avatarBg: true,
              avatarUrl: true,
            },
          },
        },
      }),
    ]);

    const seenStaffIds = new Set<string>();
    const activeUsers: Array<{
      id: string;
      name: string;
      initials: string;
      role: string;
      avatarBg: string;
      avatarUrl: string | null;
      sessionCreatedAt: Date;
    }> = [];

    for (const s of activeSessionRows) {
      if (!s.staff || s.staff.status !== 'Active' || seenStaffIds.has(s.staff.id)) continue;
      seenStaffIds.add(s.staff.id);
      activeUsers.push({
        id: s.staff.id,
        name: s.staff.name,
        initials: s.staff.initials,
        role: s.staff.role,
        avatarBg: s.staff.avatarBg,
        avatarUrl: s.staff.avatarUrl ?? null,
        sessionCreatedAt: s.createdAt,
      });
    }

    return { success: true as const, data: logs, activeUsers };
  } catch (err) {
    return handleActionError(err);
  }
}

export type ClearDataScope =
  | 'leads'
  | 'clients'
  | 'payments'
  | 'tasks_meetings'
  | 'projects'
  | 'notifications_logs'
  | 'all';

export async function getDataCountsAction() {
  try {
    await requireRealAdmin();
    const [leads, clients, payments, tasks, meetings, projects, notifications, activityLogs] =
      await Promise.all([
        prisma.lead.count(),
        prisma.client.count(),
        prisma.payment.count(),
        prisma.task.count(),
        prisma.meeting.count(),
        prisma.project.count(),
        prisma.notificationItem.count(),
        prisma.activityLog.count(),
      ]);

    return {
      success: true as const,
      data: {
        leads,
        clients,
        payments,
        tasks,
        meetings,
        projects,
        notifications,
        activityLogs,
      },
    };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function adminClearDataAction(input: { scope: ClearDataScope; password: string }) {
  try {
    const session = await requireRealAdmin();
    if (session.effectiveUser.role !== 'Admin') {
      return { success: false as const, error: 'Only Admin can clear data' };
    }

    if (!input.password || typeof input.password !== 'string') {
      return { success: false as const, error: 'Admin password is required to clear data' };
    }

    const adminStaff = await prisma.staff.findUnique({
      where: { id: session.realUser.id },
      select: { id: true, passwordHash: true, role: true, status: true },
    });

    if (
      !adminStaff ||
      adminStaff.role !== 'Admin' ||
      adminStaff.status !== 'Active' ||
      !adminStaff.passwordHash ||
      !(await verifyPassword(input.password, adminStaff.passwordHash))
    ) {
      await logActivity({
        realUserId: session.realUser.id,
        effectiveUserId: session.effectiveUser.id,
        action: 'DATA_CLEAR_DENIED',
        entity: 'System',
        entityId: input.scope,
        details: `Failed password verification attempting to clear ${input.scope}`,
      });
      return { success: false as const, error: 'Incorrect admin password' };
    }

    const scope = input.scope;
    const deleted: Record<string, number> = {};

    await prisma.$transaction(async (tx) => {
      if (scope === 'leads' || scope === 'all') {
        const notes = await tx.leadNote.deleteMany({});
        const followUps = await tx.leadFollowUp.deleteMany({});
        const leads = await tx.lead.deleteMany({});
        deleted.leadNotes = notes.count;
        deleted.leadFollowUps = followUps.count;
        deleted.leads = leads.count;
      }
      if (scope === 'clients' || scope === 'all') {
        const activities = await tx.clientActivity.deleteMany({});
        const clients = await tx.client.deleteMany({});
        deleted.clientActivities = activities.count;
        deleted.clients = clients.count;
      }
      if (scope === 'payments' || scope === 'all') {
        const payments = await tx.payment.deleteMany({});
        deleted.payments = payments.count;
      }
      if (scope === 'tasks_meetings' || scope === 'all') {
        const tasks = await tx.task.deleteMany({});
        const meetings = await tx.meeting.deleteMany({});
        deleted.tasks = tasks.count;
        deleted.meetings = meetings.count;
      }
      if (scope === 'projects' || scope === 'all') {
        const projects = await tx.project.deleteMany({});
        deleted.projects = projects.count;
      }
      if (scope === 'notifications_logs' || scope === 'all') {
        const notifications = await tx.notificationItem.deleteMany({});
        const logs = await tx.activityLog.deleteMany({});
        deleted.notifications = notifications.count;
        deleted.activityLogs = logs.count;
      }
    });

    await logActivity({
      realUserId: session.realUser.id,
      effectiveUserId: session.effectiveUser.id,
      action: scope === 'all' ? 'FULL_DATA_CLEAR' : 'DATA_CLEAR',
      entity: 'System',
      entityId: scope,
      details: `${session.realUser.name} cleared ${scope} data (${JSON.stringify(deleted)})`,
    });

    return { success: true as const, deleted };
  } catch (err) {
    return handleActionError(err);
  }
}
