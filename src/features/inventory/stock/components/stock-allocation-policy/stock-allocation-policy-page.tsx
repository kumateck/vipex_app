import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DetailPage, StatusBadge } from '@/shared/layout';
import { useGetStockAllocationPolicyQuery } from '@/features/inventory/api';
import { useAuthStore } from '@/stores/auth-store';
import { InventoryFieldList } from '../../../shared';
import { allocationStrategyLabel } from '../../utils/inventory-status-labels';

const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

export function StockAllocationPolicyPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? '');
  const { data, isLoading, error, refetch } = useGetStockAllocationPolicyQuery(
    { companyId },
    { skip: !companyId },
  );

  return (
    <DetailPage
      title="Stock Allocation Policy"
      description="How stock requests pick source locations and lots."
      status={
        data ? (
          <StatusBadge tone={data.active ? 'success' : 'neutral'}>
            {data.active ? 'Active' : 'Inactive'}
          </StatusBadge>
        ) : undefined
      }
      actions={
        <Button asChild>
          <Link to="/inventory/stock-allocation-policy/edit">Edit policy</Link>
        </Button>
      }
      loading={isLoading}
      error={error}
      onRetry={() => void refetch()}
    >
      {data ? (
        <InventoryFieldList
          items={[
            { label: 'Strategy', value: allocationStrategyLabel(data.strategy) },
            { label: 'Allow Partial', value: yesNo(data.allowPartial) },
            { label: 'Prioritize Same Branch', value: yesNo(data.prioritizeSameBranch) },
            { label: 'Max Source Locations', value: String(data.maxSourceLocations) },
            { label: 'Active', value: yesNo(data.active) },
          ]}
        />
      ) : !isLoading && !error ? (
        <p className="text-muted-foreground text-sm">No policy configured.</p>
      ) : null}
    </DetailPage>
  );
}
