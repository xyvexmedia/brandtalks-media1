import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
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

    // Format tasks to match frontend interface: relatedTo: { type, name, id }
    const formattedTasks = tasks.map((t) => ({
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
      priority: t.priority as 'High' | 'Medium' | 'Low',
      status: t.status as 'Pending' | 'In Progress' | 'Completed',
    }));

    return NextResponse.json({
      success: true,
      data: {
        staffList,
        leads,
        clients,
        payments,
        tasks: formattedTasks,
        meetings,
        projects,
        notifications,
        companySettings: settings ?? {
          companyName: 'Brandtalks Media',
          email: 'info@brandtalksmedia.com',
          phone: '+91 98765 43210',
          address: 'Calicut, Kerala, India',
        },
      },
    });
  } catch (error) {
    console.error('Error fetching CRM data:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch CRM data' },
      { status: 500 }
    );
  }
}
