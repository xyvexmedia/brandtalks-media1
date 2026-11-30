import React from 'react';
import { clsx } from 'clsx';
import { LeadStatus, ClientStatus, PaymentStatus, TaskPriority, TaskStatus, Role } from '@/types/crm';

type BadgeVariant = LeadStatus | ClientStatus | PaymentStatus | TaskPriority | TaskStatus | Role | string;

interface StatusBadgeProps {
  status: BadgeVariant;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  let colorStyles = 'bg-slate-100 text-[#17182D] border-[#EBEDF5]';

  switch (status) {
    // New / Info / Primary Purple accent
    case 'New':
    case 'In Progress':
    case 'Website':
    case 'Excel':
      colorStyles = 'bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] border-[#EDE5FF] dark:border-[#743CF5]/40';
      break;

    // Contacted / Pending / Pending Payment / Medium / Amber (Retained)
    case 'Contacted':
    case 'Pending':
    case 'Pending Payment':
    case 'Medium':
      colorStyles = 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-700/50';
      break;

    // Follow Up / Active / Processing / Blue Accent
    case 'Follow Up':
    case 'Scheduled':
    case 'Processing':
      colorStyles = 'bg-[#EFF6FF] dark:bg-blue-950/40 text-[#3B82F6] dark:text-blue-300 border-[#DBEAFE] dark:border-blue-800/50';
      break;

    // Success / Qualified / Active / Paid / Won / Completed / Low / Green (Mint)
    case 'Success':
    case 'Qualified':
    case 'Active':
    case 'Interested':
    case 'Paid':
    case 'Won':
    case 'Completed':
    case 'Closed':
    case 'Low':
      colorStyles = 'bg-[#EFFBF5] dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-[#DCF6E8] dark:border-emerald-800/50';
      break;

    // Proposal / Orange (Legacy)
    case 'Proposal':
      colorStyles = 'bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 border-orange-200/80 dark:border-orange-800/50';
      break;

    // Not Interested / Inactive / Overdue / High / Lost / Red (Rose)
    case 'Not Interested':
    case 'Inactive':
    case 'Overdue':
    case 'High':
    case 'Lost':
      colorStyles = 'bg-[#FFF1F4] dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-[#FFE0E6] dark:border-rose-800/50';
      break;

    // Roles
    case 'Admin':
      colorStyles = 'bg-[#F5F0FF] dark:bg-[#743CF5]/20 text-[#743CF5] dark:text-[#C49BFF] border-[#EDE5FF] dark:border-[#743CF5]/40 font-semibold';
      break;
    case 'Staff':
    case 'Sales':
    case 'Manager':
      colorStyles = 'bg-slate-50 dark:bg-[#1E2347] text-[#17182D] dark:text-[#F3F4F8] border-[#EBEDF5] dark:border-[#272E54]';
      break;
    case 'PDF':
      colorStyles = 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/50';
      break;
    default:
      colorStyles = 'bg-slate-50 dark:bg-[#1E2347] text-[#73788D] dark:text-[#9DA3BF] border-[#EBEDF5] dark:border-[#272E54]';
  }

  return (
    <span
      className={clsx(
        'inline-flex items-center justify-center px-2.5 py-0.5 text-xs font-medium rounded-md border tracking-tight transition-colors',
        colorStyles,
        className
      )}
    >
      {status}
    </span>
  );
};
