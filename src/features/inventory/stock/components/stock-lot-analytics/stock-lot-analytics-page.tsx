import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { ClientDataTable } from '@/shared/datatable';
import { ReportPage, SectionTabs, SummaryStrip } from '@/shared/layout';
import { useInventoryNameLookups } from '../../hooks/use-inventory-name-lookups';
import {
  FEFO_LOOKBACK_OPTIONS,
  NEAR_EXPIRY_OPTIONS,
  useStockLotAnalytics,
} from '../../hooks/use-stock-lot-analytics';
import {
  AGING_COLUMNS,
  fefoColumns,
  type AgingBucket,
  type FefoItem,
} from './stock-lot-analytics-columns';

const bucketId = (row: AgingBucket) => row.bucket;
const fefoId = (row: FefoItem) => row.movementId;

function DaysPicker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: readonly number[];
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
        <SelectTrigger className="w-32" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((days) => (
            <SelectItem key={days} value={String(days)}>
              {days} days
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function StockLotAnalyticsPage() {
  const page = useStockLotAnalytics();
  const names = useInventoryNameLookups();
  const { data, isLoading, isFetching, error, refetch } = page.query;
  const columns = useMemo(
    () => fefoColumns(names.productName, names.locationName),
    [names.productName, names.locationName],
  );
  const fefo = data?.fefoCompliance;

  return (
    <ReportPage
      title="Stock Lot Analytics"
      back={{ to: '/inventory/stock-lots', label: 'Back to lots' }}
      actions={
        <Button asChild variant="outline">
          <Link to="/inventory/stock-lots/expiry-alerts">Expiry alerts</Link>
        </Button>
      }
      filters={
        <div className="flex flex-wrap items-center gap-4">
          <DaysPicker
            label="Near-expiry window"
            value={page.daysAhead}
            options={NEAR_EXPIRY_OPTIONS}
            onChange={page.setDaysAhead}
          />
          <DaysPicker
            label="FEFO lookback"
            value={page.issueLookbackDays}
            options={FEFO_LOOKBACK_OPTIONS}
            onChange={page.setIssueLookbackDays}
          />
        </div>
      }
      hasRun
      error={error}
      onRetry={() => void refetch()}
      summary={
        data
          ? [
              { label: 'Total lots', value: String(data.totals.totalLots) },
              { label: 'On hand', value: data.totals.totalOnHand },
              { label: 'Reserved', value: data.totals.totalReserved },
              {
                label: 'Expired lots',
                value: String(data.totals.expiredLots),
                tone: data.totals.expiredLots > 0 ? 'danger' : 'neutral',
              },
              {
                label: 'Near expiry',
                value: String(data.totals.nearExpiryLots),
                tone: data.totals.nearExpiryLots > 0 ? 'warning' : 'neutral',
              },
              { label: 'At-risk qty', value: data.totals.atRiskQuantity },
            ]
          : undefined
      }
    >
      <SectionTabs
        label="Lot analytics sections"
        tabs={[
          {
            value: 'aging',
            label: 'Aging buckets',
            content: (
              <ClientDataTable
                label="Aging buckets"
                tableId="stock-lot-aging"
                columns={AGING_COLUMNS}
                getRowId={bucketId}
                rows={data?.agingBuckets ?? []}
                loading={isLoading}
                refreshing={isFetching && !isLoading}
                emptyTitle="No analytics data found."
              />
            ),
          },
          {
            value: 'fefo',
            label: 'FEFO compliance',
            content: (
              <div className="space-y-3">
                {fefo ? (
                  <SummaryStrip
                    items={[
                      { label: 'Evaluated issues', value: String(fefo.evaluatedIssues) },
                      { label: 'Compliant', value: String(fefo.compliantIssues), tone: 'success' },
                      {
                        label: 'Non-compliant',
                        value: String(fefo.nonCompliantIssues),
                        tone: fefo.nonCompliantIssues > 0 ? 'danger' : 'neutral',
                      },
                      { label: 'Compliance', value: `${fefo.complianceRatePct}%` },
                    ]}
                  />
                ) : null}
                <ClientDataTable
                  label="Non-compliant FEFO issues"
                  tableId="stock-lot-fefo"
                  columns={columns}
                  getRowId={fefoId}
                  rows={fefo?.items ?? []}
                  loading={isLoading}
                  refreshing={isFetching && !isLoading}
                  emptyTitle="No non-compliant FEFO issues found."
                />
              </div>
            ),
          },
        ]}
      />
    </ReportPage>
  );
}
