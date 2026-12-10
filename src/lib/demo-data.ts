import { Staff, Lead, Client, Payment, Task, NotificationItem, ReportItem, CompanySettings, Meeting, Project } from '@/types/crm';

// Starting state for a fresh CRM: one admin account and no business data.
// Leads, clients, payments, tasks etc. are added through the app.
export const INITIAL_STAFF: Staff[] = [
  {
    id: 'staff-1',
    name: 'Admin',
    initials: 'A',
    email: 'admin@brandtalksmedia.com',
    role: 'Admin',
    status: 'Active',
    avatarBg: 'bg-blue-100 text-blue-700',
  },
];

export const INITIAL_COMPANY_SETTINGS: CompanySettings = {
  companyName: 'Brandtalks Media',
  email: '',
  phone: '',
  address: '',
};

export const INITIAL_LEADS: Lead[] = [];

export const INITIAL_CLIENTS: Client[] = [];

export const INITIAL_PAYMENTS: Payment[] = [];

export const INITIAL_TASKS: Task[] = [];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const INITIAL_REPORTS: ReportItem[] = [];

export const INITIAL_MEETINGS: Meeting[] = [];

export const INITIAL_PROJECTS: Project[] = [];
