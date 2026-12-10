// Single source of truth for money figures across the CRM.
//
//   received = advance + PAID payments
//   balance  = max(0, total - received)
//
// Used by Dashboard, Payments, Reports, Client detail and the Staff portal so
// every page shows the same numbers.

import type { Client, Payment } from '@/types/crm';

type ClientLike = Pick<Client, 'id' | 'name' | 'company' | 'totalProjectAmount' | 'advanceAmount'>;
type PaymentLike = Pick<Payment, 'amount' | 'status' | 'company'> & { clientId?: string | null };

const norm = (s: string | null | undefined) => (s || '').trim().toLowerCase();
const amt = (n: number | null | undefined) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0);

/** Payments that belong to a client: linked by clientId, or (older records) by company/name. */
export function paymentsForClient<P extends PaymentLike>(client: ClientLike, payments: P[]): P[] {
  const names = new Set([norm(client.company), norm(client.name)].filter(Boolean));
  return payments.filter((p) =>
    p.clientId ? p.clientId === client.id : names.has(norm(p.company))
  );
}

export interface ClientFinance {
  total: number; // agreed project amount
  advance: number;
  paid: number; // PAID payments
  received: number; // advance + paid
  balance: number; // max(0, total - received)
  billed: number; // lifetime billed: advance + every invoice raised (any status)
  pending: number; // invoices not yet paid (Pending + Overdue)
  overdue: number; // invoices marked Overdue
}

export function clientFinance(client: ClientLike, payments: PaymentLike[]): ClientFinance {
  const mine = paymentsForClient(client, payments);
  const total = amt(client.totalProjectAmount);
  const advance = amt(client.advanceAmount);
  const paid = mine.filter((p) => p.status === 'Paid').reduce((s, p) => s + amt(p.amount), 0);
  const invoiced = mine.reduce((s, p) => s + amt(p.amount), 0);
  const pending = mine.filter((p) => p.status !== 'Paid').reduce((s, p) => s + amt(p.amount), 0);
  const overdue = mine.filter((p) => p.status === 'Overdue').reduce((s, p) => s + amt(p.amount), 0);
  const received = advance + paid;
  return {
    total,
    advance,
    paid,
    received,
    balance: Math.max(0, total - received),
    billed: advance + invoiced,
    pending,
    overdue,
  };
}

export interface FinanceSummary {
  total: number; // sum of client project amounts
  advance: number;
  paid: number; // all PAID payments
  received: number; // advance + paid
  balance: number; // max(0, total - received)
  pending: number; // unpaid invoices (Pending + Overdue)
  overdue: number;
}

/** Totals for a set of clients and payments (e.g. everything, or one staff member's book). */
export function financeSummary(clients: ClientLike[], payments: PaymentLike[]): FinanceSummary {
  const total = clients.reduce((s, c) => s + amt(c.totalProjectAmount), 0);
  const advance = clients.reduce((s, c) => s + amt(c.advanceAmount), 0);
  const paid = payments.filter((p) => p.status === 'Paid').reduce((s, p) => s + amt(p.amount), 0);
  const pending = payments.filter((p) => p.status !== 'Paid').reduce((s, p) => s + amt(p.amount), 0);
  const overdue = payments.filter((p) => p.status === 'Overdue').reduce((s, p) => s + amt(p.amount), 0);
  const received = advance + paid;
  return { total, advance, paid, received, balance: Math.max(0, total - received), pending, overdue };
}

export const formatINR = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

// ---------- Due dates (stored as DateTime, exchanged as "YYYY-MM-DD") ----------

/** Today's date as YYYY-MM-DD in the viewer's local time. */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** True when a due date (YYYY-MM-DD) is before today and the item isn't done. */
export function isOverdue(dueDate: string | null | undefined, done: boolean): boolean {
  if (done || !dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return false;
  return dueDate < todayISO();
}

/** "2026-12-10" -> "10 Dec 2026" (falls back to the raw text). */
export function formatDueDate(dueDate: string | null | undefined): string {
  if (!dueDate) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate);
  if (!m) return dueDate;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
