import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetInventoryEnterpriseKpisQuery } from '@/features/inventory/api';
import { PageError, PageHeader, PageShell, SummaryStrip } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';

/** Inventory enterprise KPIs (ERP dashboard pattern). Same query and figures as before. */
export function InventoryEnterpriseKpisPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [days, setDays] = useState('30');
  const query = useGetInventoryEnterpriseKpisQuery(
    { companyId: companyId ?? '', days: Number(days) },
    { skip: !companyId },
  );
  const data = query.data;

  return (
    <PageShell>
      <PageHeader
        title="Inventory enterprise KPIs"
        description="Movements, service level and aging risk over the reporting window."
        actions={
          <div className="flex items-center gap-2">
            <Label
              htmlFor="kpi-window-days"
              className="text-muted-foreground text-xs whitespace-nowrap"
            >
              Window (days)
            </Label>
            <Input
              id="kpi-window-days"
              type="number"
              min={1}
              value={days}
              onChange={(event) => setDays(event.target.value)}
              className="w-20 tabular-nums"
            />
          </div>
        }
      />
      {query.error ? <PageError error={query.error} onRetry={() => void query.refetch()} /> : null}
      {query.isLoading ? (
        <Skeleton aria-busy="true" className="h-40 w-full" />
      ) : (
        <div className="space-y-layout">
          <SummaryStrip
            items={[
              {
                label: 'Movement count',
                value: data?.movements.count ?? 0,
                hint: `Issue ${data?.movements.issueQuantity ?? '0'} · Receipt ${data?.movements.receiptQuantity ?? '0'}`,
              },
              {
                label: 'Service level',
                value: `${data?.serviceLevel.fillRatePct ?? 0}%`,
                hint: `Requested ${data?.serviceLevel.requestedQuantity ?? '0'} · Fulfilled ${data?.serviceLevel.fulfilledQuantity ?? '0'}`,
              },
              {
                label: 'Aging risk',
                value: data?.aging.atRiskQuantity ?? '0',
                tone: 'warning',
                hint: `Near-expiry lots ${data?.aging.nearExpiryLots ?? 0} · Expired lots ${data?.aging.expiredLots ?? 0}`,
              },
            ]}
          />
        </div>
      )}
    </PageShell>
  );
}
