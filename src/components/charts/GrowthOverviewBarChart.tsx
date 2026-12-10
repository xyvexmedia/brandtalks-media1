"use client";

import React from 'react';
import { useCrm } from '@/context/CrmContext';
import { bucketByMonth, formatRupeeShort } from '@/lib/chart-utils';
import { MonthlyBarChart } from './MonthlyBarChart';

/** Monthly revenue received (paid payments), last 6 months. */
export const GrowthOverviewBarChart: React.FC = () => {
  const { payments } = useCrm();
  const data = bucketByMonth(
    payments.filter((p) => p.status === 'Paid'),
    (p) => p.date,
    (p) => p.amount
  );

  return (
    <MonthlyBarChart
      title="Growth Overview"
      subtitle="Revenue received per month"
      data={data}
      formatValue={formatRupeeShort}
      emptyText="No payments received yet"
    />
  );
};
