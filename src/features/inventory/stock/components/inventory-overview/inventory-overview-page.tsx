import { useMemo, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { useGetInventoryDashboardSummaryQuery } from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { PageError, PageHeader, PageShell, SectionTabs, SummaryStrip } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { InventoryQuickLinks } from './inventory-quick-links';
import { LowStockTable, OpenMaintenanceTable } from './inventory-overview-tables';

const ALL_LOCATIONS = 'all';

/** Inventory dashboard (ERP dashboard pattern): scope, key figures, exception lists, shortcuts. */
export function InventoryOverviewPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const [locationId, setLocationId] = useState<string>(ALL_LOCATIONS);
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const args = useMemo(
    () =>
      companyId
        ? {
            companyId,
            locationId: locationId === ALL_LOCATIONS ? null : locationId,
            lowStockLimit: 15,
          }
        : undefined,
    [companyId, locationId],
  );
  const query = useGetInventoryDashboardSummaryQuery(args, { skip: !args });
  const totals = query.data?.totals;
  const value = (v: number | string | undefined, fallback: number | string) =>
    query.isLoading ? '…' : (v ?? fallback);

  return (
    <PageShell>
      <PageHeader
        title="Inventory dashboard"
        description="Stock position, low-stock signals and open maintenance for the selected scope."
        actions={
          <Select value={locationId} onValueChange={setLocationId}>
            <SelectTrigger aria-label="Location scope" className="w-56">
              <SelectValue placeholder="Select location scope" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_LOCATIONS}>All locations</SelectItem>
              {locations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      {query.error ? <PageError error={query.error} onRetry={() => void query.refetch()} /> : null}
      <SummaryStrip
        items={[
          { label: 'In-scope locations', value: value(totals?.totalLocations, 0) },
          { label: 'SKUs with stock', value: value(totals?.totalSkus, 0) },
          { label: 'Total quantity (base)', value: value(totals?.totalQuantity, '0') },
          { label: 'Low stock SKUs', value: value(totals?.lowStockCount, 0), tone: 'warning' },
          { label: 'Out of stock SKUs', value: value(totals?.outOfStockCount, 0), tone: 'danger' },
          { label: 'Open maintenance qty', value: value(totals?.openMaintenanceQty, '0') },
          { label: 'Open missing qty', value: value(totals?.missingQty, '0') },
        ]}
      />
      <SectionTabs
        label="Inventory signals"
        tabs={[
          {
            value: 'low-stock',
            label: 'Low stock',
            count: query.data?.lowStockItems?.length,
            content: <LowStockTable data={query.data} loading={query.isLoading} />,
          },
          {
            value: 'maintenance',
            label: 'Open maintenance / missing',
            count: query.data?.openMaintenanceItems?.length,
            content: <OpenMaintenanceTable data={query.data} loading={query.isLoading} />,
          },
        ]}
      />
      <InventoryQuickLinks />
    </PageShell>
  );
}
