export type Role = 'Admin' | 'Staff';

export interface Staff {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: Role;
  status: 'Active' | 'Inactive';
  avatarBg: string;
  avatarUrl?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  bio?: string | null;
  twoFactorEnabled?: boolean;
  lastLoginAt?: string | Date | null;
}

export type LeadStatus = 'New' | 'Contacted' | 'Interested' | 'Follow Up' | 'Not Interested' | 'Success';

export interface LeadNote {
  id: string;
  author: string;
  date: string;
  content: string;
}

export interface LeadFollowUp {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface Lead {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  company: string;
  email: string;
  phone: string;
  status: LeadStatus;
  assignedStaffId: string;
  date: string;
  value: number;
  source: string;
  notes: LeadNote[];
  followUps: LeadFollowUp[];
}

export type ClientStatus = 'Active' | 'Processing' | 'Inactive' | 'Pending' | 'Pending Payment';

export interface ClientActivity {
  id: string;
  type: 'call' | 'email' | 'meeting' | 'payment' | 'note';
  title: string;
  description: string;
  date: string;
  user: string;
}

export interface Client {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  email: string;
  phone: string;
  company: string;
  status: ClientStatus;
  assignedStaffId: string;
  joinedDate: string;
  address: string;
  totalRevenue: number;
  activities: ClientActivity[];
  requirements?: string;
  totalProjectAmount?: number;
  advanceAmount?: number;
  projectDueDate?: string;
}

export type PaymentStatus = 'Paid' | 'Pending' | 'Overdue';

export interface Payment {
  id: string;
  invoiceNumber: string;
  company: string;
  serviceCategory: string;
  amount: number;
  status: PaymentStatus;
  date: string;
  /** Due date as YYYY-MM-DD ('' if not set) */
  dueDate: string;
  /** Client this invoice belongs to (older records may only match by company) */
  clientId?: string | null;
  assignedStaffId: string;
}

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface Task {
  id: string;
  title: string;
  description: string;
  relatedTo: {
    type: 'Lead' | 'Client';
    name: string;
    id: string;
  };
  assignedStaffId: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
}

export type NotificationCategory = 'All' | 'Payments' | 'Leads' | 'Clients' | 'System';

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  category: 'Payments' | 'Leads' | 'Clients' | 'System';
  read: boolean;
  type: 'due' | 'overdue' | 'lead' | 'followup' | 'received' | 'client' | 'report' | 'status';
}

export interface ReportItem {
  id: string;
  name: string;
  date: string;
  count: string;
  format: 'PDF' | 'Excel';
  size: string;
}

export interface CompanySettings {
  companyName: string;
  email: string;
  phone: string;
  address: string;
}

export type MeetingStatus = 'Scheduled' | 'Completed' | 'Cancelled';

export interface Meeting {
  id: string;
  title: string;
  clientOrLeadName: string;
  relatedType: 'Lead' | 'Client';
  relatedId: string;
  assignedStaffId: string;
  date: string;
  time: string;
  duration: string;
  type: 'Video Call' | 'In-Person' | 'Phone Call';
  meetingLink?: string;
  status: MeetingStatus;
}

export type ProjectStatus = 'In Progress' | 'Closed' | 'On Hold' | 'Planning';

export interface Project {
  id: string;
  name: string;
  clientName: string;
  clientId: string;
  assignedStaffId: string;
  value: number;
  status: ProjectStatus;
  startDate: string;
  closedDate?: string;
  category: string;
}
