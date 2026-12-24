import type { ReportOptions } from '../types/reports-center.types';

/** Limit the draft choices while preserving all names for the last loaded report and its exports. */
export function deliveryOptionsForBranch(options: ReportOptions, branchId: string | null) {
  if (!branchId) return options;
  return {
    ...options,
    riders: options.riders.filter((person) => person.branchId === branchId),
    deliveryCashiers: options.deliveryCashiers.filter((person) => person.branchId === branchId),
  };
}
