"use client";

import React from 'react';
import { LeadStatusOverview } from './LeadStatusOverview';

// Export LeadStatusOverview as the default and as LeadConversionFunnel for backwards compatibility
export { LeadStatusOverview };
export const LeadConversionFunnel: React.FC = () => {
  return <LeadStatusOverview />;
};
