import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PageHeader, PageShell } from '@/shared/layout';

export function StockTransfersCreatePage() {
  return (
    <PageShell width="form">
      <PageHeader
        title="Manual stock transfer is disabled"
        description="Use stock requests as the single internal transfer workflow. Transfers are generated automatically from request fulfillment."
        back={{ to: '/inventory/stock-transfers', label: 'Back to transfer shipments' }}
        actions={
          <Button asChild>
            <Link to="/inventory/stock-requests/new">Create stock request</Link>
          </Button>
        }
      />
    </PageShell>
  );
}
