// Helpers for building charts from real CRM records (no hardcoded figures).

export interface MonthBucket {
  key: string; // e.g. "2026-12"
  label: string; // e.g. "Dec"
  value: number;
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Empty buckets for the last `count` months, ending with the current month. */
export function lastMonths(count = 6): MonthBucket[] {
  const now = new Date();
  const buckets: MonthBucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: monthKey(d),
      label: d.toLocaleDateString('en-US', { month: 'short' }),
      value: 0,
    });
  }
  return buckets;
}

/** Sum `getValue(item)` into monthly buckets using each item's date string. */
export function bucketByMonth<T>(
  items: T[],
  getDate: (item: T) => string | undefined,
  getValue: (item: T) => number = () => 1,
  count = 6
): MonthBucket[] {
  const buckets = lastMonths(count);
  const index = new Map(buckets.map((b) => [b.key, b]));
  for (const item of items) {
    const raw = getDate(item);
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) continue;
    const bucket = index.get(monthKey(d));
    if (bucket) bucket.value += getValue(item) || 0;
  }
  return buckets;
}

/** Compact rupee label: ₹950, ₹12.5K, ₹3.2L, ₹1.1Cr */
export function formatRupeeShort(n: number): string {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1).replace(/\.0$/, '')}L`;
  if (n >= 1e3) return `₹${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return `₹${Math.round(n)}`;
}
