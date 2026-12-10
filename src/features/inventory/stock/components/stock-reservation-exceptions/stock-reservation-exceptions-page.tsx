import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DetailPage } from '@/shared/layout';
import { useGetStockReservationExceptionsSummaryQuery } from '@/features/inventory/api';
import { useAuthStore } from '@/stores/auth-store';

export function StockReservationExceptionsPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? '');
  const { data, isLoading, error, refetch } = useGetStockReservationExceptionsSummaryQuery(
    { companyId },
    { skip: !companyId },
  );

  return (
    <DetailPage
      title="Reservation Exceptions"
      description="Open and short reservations across the company."
      actions={
        <Button asChild variant="outline">
          <Link to="/inventory/stock-reservations">Reservations</Link>
        </Button>
      }
      loading={isLoading}
      error={error}
      onRetry={() => void refetch()}
      summary={
        data
          ? [
              { label: 'Open Reservations', value: String(data.openCount) },
              {
                label: 'Short Reservations',
                value: String(data.shortCount),
                tone: Number(data.shortCount) > 0 ? 'danger' : 'neutral',
              },
              { label: 'Total Short Quantity', value: String(data.shortQty) },
              { label: 'Pending Quantity', value: String(data.pendingQty) },
            ]
          : undefined
      }
    >
      {!isLoading && !data && !error ? (
        <p className="text-muted-foreground text-sm">No exception data.</p>
      ) : null}
    </DetailPage>
  );
}
