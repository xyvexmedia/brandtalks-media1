import React from 'react';
import { isOverdue } from '@/lib/finance';

/** Small red "Overdue" pill shown when a due date has passed and the item isn't done. */
export const OverdueBadge: React.FC<{ dueDate: string | null | undefined; done: boolean }> = ({ dueDate, done }) =>
  isOverdue(dueDate, done) ? (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase tracking-wide">
      Overdue
    </span>
  ) : null;
