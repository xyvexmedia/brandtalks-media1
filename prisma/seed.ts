import { PrismaClient } from '@prisma/client';
import {
  INITIAL_STAFF,
  INITIAL_COMPANY_SETTINGS,
  INITIAL_LEADS,
  INITIAL_CLIENTS,
  INITIAL_PAYMENTS,
  INITIAL_TASKS,
  INITIAL_MEETINGS,
  INITIAL_PROJECTS,
  INITIAL_NOTIFICATIONS,
} from '../src/lib/demo-data';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting CRM database seeding...');

  // 1. Company Settings
  await prisma.companySettings.upsert({
    where: { id: 'default' },
    update: INITIAL_COMPANY_SETTINGS,
    create: { id: 'default', ...INITIAL_COMPANY_SETTINGS },
  });

  // 2. Staff
  for (const staff of INITIAL_STAFF) {
    await prisma.staff.upsert({
      where: { id: staff.id },
      update: staff,
      create: staff,
    });
  }

  // 3. Leads (with notes & followUps)
  for (const lead of INITIAL_LEADS) {
    const { notes, followUps, ...leadData } = lead;
    await prisma.lead.upsert({
      where: { id: lead.id },
      update: {
        ...leadData,
        notes: {
          deleteMany: {},
          create: notes.map((n) => ({
            id: n.id,
            author: n.author,
            date: n.date,
            content: n.content,
          })),
        },
        followUps: {
          deleteMany: {},
          create: followUps.map((f) => ({
            id: f.id,
            title: f.title,
            dueDate: f.dueDate,
            completed: f.completed,
          })),
        },
      },
      create: {
        ...leadData,
        notes: {
          create: notes.map((n) => ({
            id: n.id,
            author: n.author,
            date: n.date,
            content: n.content,
          })),
        },
        followUps: {
          create: followUps.map((f) => ({
            id: f.id,
            title: f.title,
            dueDate: f.dueDate,
            completed: f.completed,
          })),
        },
      },
    });
  }

  // 4. Clients (with activities)
  for (const client of INITIAL_CLIENTS) {
    const { activities, ...clientData } = client;
    await prisma.client.upsert({
      where: { id: client.id },
      update: {
        ...clientData,
        activities: {
          deleteMany: {},
          create: activities.map((a) => ({
            id: a.id,
            type: a.type,
            title: a.title,
            description: a.description,
            date: a.date,
            user: a.user,
          })),
        },
      },
      create: {
        ...clientData,
        activities: {
          create: activities.map((a) => ({
            id: a.id,
            type: a.type,
            title: a.title,
            description: a.description,
            date: a.date,
            user: a.user,
          })),
        },
      },
    });
  }

  // 5. Payments
  for (const payment of INITIAL_PAYMENTS) {
    await prisma.payment.upsert({
      where: { id: payment.id },
      update: payment,
      create: payment,
    });
  }

  // 6. Tasks
  for (const task of INITIAL_TASKS) {
    await prisma.task.upsert({
      where: { id: task.id },
      update: {
        title: task.title,
        description: task.description,
        relatedType: task.relatedTo.type,
        relatedName: task.relatedTo.name,
        relatedId: task.relatedTo.id,
        assignedStaffId: task.assignedStaffId,
        dueDate: task.dueDate,
        priority: task.priority,
        status: task.status,
      },
      create: {
        id: task.id,
        title: task.title,
        description: task.description,
        relatedType: task.relatedTo.type,
        relatedName: task.relatedTo.name,
        relatedId: task.relatedTo.id,
        assignedStaffId: task.assignedStaffId,
        dueDate: task.dueDate,
        priority: task.priority,
        status: task.status,
      },
    });
  }

  // 7. Meetings
  for (const meeting of INITIAL_MEETINGS) {
    await prisma.meeting.upsert({
      where: { id: meeting.id },
      update: meeting,
      create: meeting,
    });
  }

  // 8. Projects
  for (const project of INITIAL_PROJECTS) {
    await prisma.project.upsert({
      where: { id: project.id },
      update: project,
      create: project,
    });
  }

  // 9. Notifications
  for (const notif of INITIAL_NOTIFICATIONS) {
    await prisma.notificationItem.upsert({
      where: { id: notif.id },
      update: notif,
      create: notif,
    });
  }

  console.log('✅ CRM database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
