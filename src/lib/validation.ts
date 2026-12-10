import { z } from 'zod';

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Interested',
  'Follow Up',
  'Not Interested',
  'Success',
] as const;

export const CLIENT_STATUSES = [
  'Active',
  'Processing',
  'Inactive',
  'Pending',
  'Pending Payment',
] as const;

export const PAYMENT_STATUSES = ['Paid', 'Pending', 'Overdue'] as const;
export const TASK_PRIORITIES = ['High', 'Medium', 'Low'] as const;
export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed'] as const;
export const MEETING_TYPES = ['Video Call', 'In-Person', 'Phone Call'] as const;
export const MEETING_STATUSES = ['Scheduled', 'Completed', 'Cancelled'] as const;
export const PROJECT_STATUSES = ['In Progress', 'Closed', 'On Hold', 'Planning'] as const;
export const STAFF_ROLES = ['Admin', 'Staff'] as const;
export const STAFF_STATUSES = ['Active', 'Inactive'] as const;
export const ACTIVITY_TYPES = ['call', 'email', 'meeting', 'payment', 'note'] as const;
export const RELATED_TYPES = ['Lead', 'Client'] as const;

const nameString = z.string().trim().min(1, 'Name is required').max(100, 'Name must be at most 100 characters');
const optionalShortString = z.string().trim().max(100).optional().default('');
const optionalEmailString = z
  .string()
  .trim()
  .max(254)
  .refine((val) => val === '' || z.string().email().safeParse(val).success, {
    message: 'Invalid email format',
  })
  .optional()
  .default('');

const optionalPhoneString = z
  .string()
  .trim()
  .max(20, 'Phone must be at most 20 characters')
  .refine((val) => val === '' || /^[0-9+\s-]+$/.test(val), {
    message: 'Phone may only contain digits, +, spaces, and -',
  })
  .optional()
  .default('');

const amountNumber = z
  .number()
  .finite()
  .min(0, 'Amount must be at least 0')
  .max(100_000_000, 'Amount cannot exceed 100,000,000');

const notesString = z.string().trim().max(2000, 'Text must be at most 2000 characters');

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (val === '') return true;
      try {
        const u = new URL(val);
        return u.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Meeting link must be a valid https:// URL' }
  )
  .optional()
  .nullable();

export const leadInputSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  name: nameString,
  company: z.string().trim().max(100).optional().default(''),
  email: optionalEmailString,
  phone: optionalPhoneString,
  status: z.enum(LEAD_STATUSES).default('New'),
  assignedStaffId: z.string().trim().max(100).optional(),
  date: z.string().trim().max(50).optional(),
  value: amountNumber.optional().default(0),
  source: optionalShortString,
});

export const leadNoteInputSchema = z.object({
  leadId: z.string().trim().min(1).max(100),
  content: notesString.min(1, 'Note content is required'),
});

export const leadFollowUpInputSchema = z.object({
  leadId: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1, 'Title is required').max(200),
  dueDate: z.string().trim().min(1, 'Due date is required').max(50),
});

export const clientInputSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  name: nameString,
  email: optionalEmailString,
  phone: optionalPhoneString,
  company: z.string().trim().max(100).optional().default(''),
  status: z.enum(CLIENT_STATUSES).default('Active'),
  assignedStaffId: z.string().trim().max(100).optional(),
  joinedDate: z.string().trim().max(50).optional(),
  address: z.string().trim().max(300).optional().default(''),
  totalRevenue: amountNumber.optional().default(0),
  requirements: notesString.optional().nullable(),
  totalProjectAmount: amountNumber.optional().nullable(),
  advanceAmount: amountNumber.optional().nullable(),
  projectDueDate: z.string().trim().max(50).optional().nullable(),
});

export const clientActivityInputSchema = z.object({
  clientId: z.string().trim().min(1).max(100),
  type: z.enum(ACTIVITY_TYPES),
  title: z.string().trim().min(1).max(150),
  description: notesString.optional().default(''),
});

export const paymentInputSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  company: z.string().trim().min(1, 'Company is required').max(100),
  serviceCategory: z.string().trim().min(1, 'Service category is required').max(100),
  amount: amountNumber,
  status: z.enum(PAYMENT_STATUSES).default('Pending'),
  date: z.string().trim().max(50).optional(),
  dueDate: z.string().trim().min(1, 'Due date is required').max(50),
  assignedStaffId: z.string().trim().max(100).optional(),
});

export const taskInputSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  title: z.string().trim().min(1, 'Title is required').max(150),
  description: notesString.optional().default(''),
  relatedType: z.enum(RELATED_TYPES),
  relatedName: z.string().trim().min(1).max(100),
  relatedId: z.string().trim().min(1).max(100),
  assignedStaffId: z.string().trim().max(100).optional(),
  dueDate: z.string().trim().min(1, 'Due date is required').max(50),
  priority: z.enum(TASK_PRIORITIES).default('Medium'),
  status: z.enum(TASK_STATUSES).default('Pending'),
});

export const meetingInputSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  title: z.string().trim().min(1, 'Title is required').max(150),
  clientOrLeadName: z.string().trim().min(1).max(100),
  relatedType: z.enum(RELATED_TYPES),
  relatedId: z.string().trim().min(1).max(100),
  assignedStaffId: z.string().trim().max(100).optional(),
  date: z.string().trim().min(1).max(50),
  time: z.string().trim().min(1).max(50),
  duration: z.string().trim().min(1).max(50),
  type: z.enum(MEETING_TYPES).default('Video Call'),
  meetingLink: optionalHttpsUrl,
  status: z.enum(MEETING_STATUSES).default('Scheduled'),
});

export const projectInputSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  name: nameString,
  clientName: z.string().trim().min(1).max(100),
  clientId: z.string().trim().min(1).max(100),
  assignedStaffId: z.string().trim().max(100).optional(),
  value: amountNumber.optional().default(0),
  status: z.enum(PROJECT_STATUSES).default('In Progress'),
  startDate: z.string().trim().min(1).max(50),
  closedDate: z.string().trim().max(50).optional().nullable(),
  category: z.string().trim().min(1).max(100),
});

export const companySettingsInputSchema = z.object({
  companyName: nameString,
  email: optionalEmailString,
  phone: optionalPhoneString,
  address: z.string().trim().max(300).optional().default(''),
});
