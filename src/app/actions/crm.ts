"use server";

import { prisma } from '@/lib/prisma';
import {
  Staff,
  Lead,
  Client,
  Payment,
  Task,
  NotificationItem,
  CompanySettings,
  Meeting,
  Project,
  LeadNote,
  LeadFollowUp,
  ClientActivity,
} from '@/types/crm';

export async function getCrmData() {
  try {
    const [
      staffList,
      leads,
      clients,
      payments,
      tasks,
      meetings,
      projects,
      notifications,
      settings,
    ] = await Promise.all([
      prisma.staff.findMany({ orderBy: { createdAt: 'asc' } }),
      prisma.lead.findMany({
        include: { notes: true, followUps: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.client.findMany({
        include: { activities: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.task.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.meeting.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.project.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.notificationItem.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.companySettings.findFirst({ where: { id: 'default' } }),
    ]);

    const formattedTasks: Task[] = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      relatedTo: {
        type: t.relatedType as 'Lead' | 'Client',
        name: t.relatedName,
        id: t.relatedId,
      },
      assignedStaffId: t.assignedStaffId,
      dueDate: t.dueDate,
      priority: t.priority as Task['priority'],
      status: t.status as Task['status'],
    }));

    return {
      success: true,
      data: {
        staffList: staffList as Staff[],
        leads: leads as Lead[],
        clients: clients as Client[],
        payments: payments as Payment[],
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
    console.error('Failed to get CRM data from DB:', err);
    return { success: false, error: String(err) };
  }
}

// Leads
export async function createOrUpdateLead(lead: Lead) {
  try {
    const { notes, followUps, ...data } = lead;
    const result = await prisma.lead.upsert({
      where: { id: lead.id },
      update: {
        ...data,
      },
      create: {
        ...data,
        notes: {
          create: notes?.map((n) => ({
            id: n.id,
            author: n.author,
            date: n.date,
            content: n.content,
          })) || [],
        },
        followUps: {
          create: followUps?.map((f) => ({
            id: f.id,
            title: f.title,
            dueDate: f.dueDate,
            completed: f.completed,
          })) || [],
        },
      },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error saving lead:', err);
    return { success: false, error: String(err) };
  }
}

export async function addLeadNoteAction(leadId: string, note: LeadNote) {
  try {
    const created = await prisma.leadNote.create({
      data: {
        id: note.id,
        leadId,
        author: note.author,
        date: note.date,
        content: note.content,
      },
    });
    return { success: true, data: created };
  } catch (err) {
    console.error('Error adding lead note:', err);
    return { success: false, error: String(err) };
  }
}

export async function addLeadFollowUpAction(leadId: string, followUp: LeadFollowUp) {
  try {
    const created = await prisma.leadFollowUp.create({
      data: {
        id: followUp.id,
        leadId,
        title: followUp.title,
        dueDate: followUp.dueDate,
        completed: followUp.completed,
      },
    });
    return { success: true, data: created };
  } catch (err) {
    console.error('Error adding follow-up:', err);
    return { success: false, error: String(err) };
  }
}

export async function toggleLeadFollowUpAction(followUpId: string, completed: boolean) {
  try {
    await prisma.leadFollowUp.update({
      where: { id: followUpId },
      data: { completed },
    });
    return { success: true };
  } catch (err) {
    console.error('Error toggling follow-up:', err);
    return { success: false, error: String(err) };
  }
}

// Clients
export async function createOrUpdateClient(client: Client) {
  try {
    const { activities, ...data } = client;
    const result = await prisma.client.upsert({
      where: { id: client.id },
      update: { ...data },
      create: {
        ...data,
        activities: {
          create: activities?.map((a) => ({
            id: a.id,
            type: a.type,
            title: a.title,
            description: a.description,
            date: a.date,
            user: a.user,
          })) || [],
        },
      },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error saving client:', err);
    return { success: false, error: String(err) };
  }
}

export async function addClientActivityAction(clientId: string, activity: ClientActivity) {
  try {
    const created = await prisma.clientActivity.create({
      data: {
        id: activity.id,
        clientId,
        type: activity.type,
        title: activity.title,
        description: activity.description,
        date: activity.date,
        user: activity.user,
      },
    });
    return { success: true, data: created };
  } catch (err) {
    console.error('Error adding client activity:', err);
    return { success: false, error: String(err) };
  }
}

// Payments
export async function createOrUpdatePayment(payment: Payment) {
  try {
    const result = await prisma.payment.upsert({
      where: { id: payment.id },
      update: { ...payment },
      create: { ...payment },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error saving payment:', err);
    return { success: false, error: String(err) };
  }
}

export async function deletePaymentAction(id: string) {
  try {
    await prisma.payment.delete({ where: { id } });
    return { success: true };
  } catch (err) {
    console.error('Error deleting payment:', err);
    return { success: false, error: String(err) };
  }
}

// Tasks
export async function createOrUpdateTask(task: Task) {
  try {
    const data = {
      title: task.title,
      description: task.description,
      relatedType: task.relatedTo.type,
      relatedName: task.relatedTo.name,
      relatedId: task.relatedTo.id,
      assignedStaffId: task.assignedStaffId,
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status,
    };
    const result = await prisma.task.upsert({
      where: { id: task.id },
      update: data,
      create: { id: task.id, ...data },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error saving task:', err);
    return { success: false, error: String(err) };
  }
}

export async function deleteTaskAction(id: string) {
  try {
    await prisma.task.delete({ where: { id } });
    return { success: true };
  } catch (err) {
    console.error('Error deleting task:', err);
    return { success: false, error: String(err) };
  }
}

// Meetings
export async function createOrUpdateMeeting(meeting: Meeting) {
  try {
    const result = await prisma.meeting.upsert({
      where: { id: meeting.id },
      update: { ...meeting },
      create: { ...meeting },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error saving meeting:', err);
    return { success: false, error: String(err) };
  }
}

// Projects
export async function createOrUpdateProject(project: Project) {
  try {
    const result = await prisma.project.upsert({
      where: { id: project.id },
      update: { ...project },
      create: { ...project },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error saving project:', err);
    return { success: false, error: String(err) };
  }
}

// Staff
export async function createOrUpdateStaff(staff: Staff) {
  try {
    const result = await prisma.staff.upsert({
      where: { id: staff.id },
      update: { ...staff },
      create: { ...staff },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error saving staff:', err);
    return { success: false, error: String(err) };
  }
}

// Company Settings
export async function updateCompanySettingsAction(settings: Partial<CompanySettings>) {
  try {
    const result = await prisma.companySettings.upsert({
      where: { id: 'default' },
      update: settings,
      create: {
        id: 'default',
        companyName: settings.companyName || 'Brandtalks Media',
        email: settings.email || 'info@brandtalksmedia.com',
        phone: settings.phone || '+91 98765 43210',
        address: settings.address || 'Calicut, Kerala, India',
      },
    });
    return { success: true, data: result };
  } catch (err) {
    console.error('Error updating company settings:', err);
    return { success: false, error: String(err) };
  }
}

// Notifications
export async function markNotificationReadAction(id: string) {
  try {
    await prisma.notificationItem.update({
      where: { id },
      data: { read: true },
    });
    return { success: true };
  } catch (err) {
    console.error('Error marking notification read:', err);
    return { success: false, error: String(err) };
  }
}

export async function markAllNotificationsReadAction() {
  try {
    await prisma.notificationItem.updateMany({
      data: { read: true },
    });
    return { success: true };
  } catch (err) {
    console.error('Error marking all notifications read:', err);
    return { success: false, error: String(err) };
  }
}
