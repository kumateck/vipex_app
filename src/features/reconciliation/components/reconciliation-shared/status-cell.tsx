import { StatusBadge, type StatusTone } from '@/shared/layout';
import { statusOf } from '../../utils/reconciliation-format';

export function ReconciliationStatus({
  map,
  status,
}: {
  map: Record<number, { label: string; tone: StatusTone }>;
  status: number;
}) {
  const s = statusOf(map, status);
  return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
}

/** Right-aligned money cell. */
export function MoneyCell({ children }: { children: string }) {
  return <span className="block text-right tabular-nums">{children}</span>;
}
