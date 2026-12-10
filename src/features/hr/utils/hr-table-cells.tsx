import { StatusBadge } from '@/shared/layout';

export const orDash = (value: string | null | undefined) => value || '-';

/** Whole, non-negative day counts, as the pages always showed them. */
export const dayCount = (value: number | null | undefined) => Math.max(0, Number(value ?? 0));

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <StatusBadge tone={active ? 'success' : 'neutral'}>
      {active ? 'Active' : 'Inactive'}
    </StatusBadge>
  );
}
