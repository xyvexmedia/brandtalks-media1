import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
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

function computeInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'AD'
  );
}

async function main() {
  console.log('Starting CRM database seeding...');

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || 'Admin';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to seed the initial admin.');
  }

  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const adminPasswordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.staff.upsert({
    where: { email: adminEmail },
    update: {
      role: 'Admin',
      status: 'Active',
      passwordHash: adminPasswordHash,
    },
    create: {
      name: adminName,
      initials: computeInitials(adminName),
      email: adminEmail,
      role: 'Admin',
      status: 'Active',
      avatarBg: 'bg-purple-100 text-purple-700',
      passwordHash: adminPasswordHash,
    },
  });

  // Ensure default CompanySettings row exists
  await prisma.companySettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      companyName: 'Brandtalks Media',
      email: adminEmail,
      phone: '',
      address: '',
    },
  });

  if (process.env.SEED_DEMO === 'true') {
    console.log('SEED_DEMO=true detected — seeding demo data for local development...');

    await prisma.companySettings.upsert({
      where: { id: 'default' },
      update: INITIAL_COMPANY_SETTINGS,
      create: { id: 'default', ...INITIAL_COMPANY_SETTINGS },
    });

    for (const staff of INITIAL_STAFF) {
      const normalizedEmail = staff.email.toLowerCase();
      await prisma.staff.upsert({
        where: { email: normalizedEmail },
        update: {
          name: staff.name,
          initials: staff.initials,
          role: staff.role,
          status: staff.status,
          avatarBg: staff.avatarBg,
          passwordHash: adminPasswordHash,
        },
        create: {
          id: staff.id,
          name: staff.name,
          initials: staff.initials,
          email: normalizedEmail,
          role: staff.role,
          status: staff.status,
          avatarBg: staff.avatarBg,
          passwordHash: adminPasswordHash,
        },
      });
    }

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

    for (const payment of INITIAL_PAYMENTS) {
      await prisma.payment.upsert({
        where: { id: payment.id },
        update: payment,
        create: payment,
      });
    }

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

    for (const meeting of INITIAL_MEETINGS) {
      await prisma.meeting.upsert({
        where: { id: meeting.id },
        update: meeting,
        create: meeting,
      });
    }

    for (const project of INITIAL_PROJECTS) {
      await prisma.project.upsert({
        where: { id: project.id },
        update: project,
        create: project,
      });
    }

    for (const notif of INITIAL_NOTIFICATIONS) {
      await prisma.notificationItem.upsert({
        where: { id: notif.id },
        update: notif,
        create: notif,
      });
    }
  }

  console.log('CRM database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
