"use client";

import React from 'react';
import { useCrm } from '@/context/CrmContext';
import { bucketByMonth } from '@/lib/chart-utils';
import { MonthlyBarChart } from './MonthlyBarChart';

/** New leads added per month, last 6 months. */
export const LeadGrowthChart: React.FC = () => {
  const { leads } = useCrm();
  const data = bucketByMonth(leads, (l) => l.date);

  return (
    <MonthlyBarChart
      title="Lead Growth Trend"
      subtitle="New leads per month"
      data={data}
      emptyText="No leads added yet"
    />
  );
};
