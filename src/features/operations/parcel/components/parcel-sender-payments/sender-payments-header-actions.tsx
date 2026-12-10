import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PAYMENT_TYPE_LEGEND } from './constants';

/** Payment-type dot legend and the manual refresh button for the page header. */
export function SenderPaymentsHeaderActions({
  isRefreshing,
  onRefresh,
}: {
  isRefreshing: boolean;
  onRefresh: () => void;
}) {
  return (
    <>
      {PAYMENT_TYPE_LEGEND.map((item) => (
        <div key={item.label} className="inline-flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-full ${item.dotClassName}`} />
          <span className="text-muted-foreground text-xs">{item.label}</span>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={isRefreshing}
        aria-label="Refresh sender payments"
      >
        <RefreshCw className={isRefreshing ? 'animate-spin' : undefined} />
        {isRefreshing ? 'Refreshing...' : 'Refresh'}
      </Button>
    </>
  );
}
