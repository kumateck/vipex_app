import { ReceiptText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { canViewMyDailySales } from '@/shared/reporting';
import { useAuthStore } from '@/stores/auth-store';

export function MyDailySalesLink() {
  const visible = useAuthStore((state) => canViewMyDailySales(state.user));
  if (!visible) return null;
  return (
    <Button size="sm" variant="outline" asChild>
      <Link to="/cashier/my-daily-sales" title="My Daily Sales" aria-label="My Daily Sales">
        <ReceiptText aria-hidden="true" />
        <span className="hidden xl:inline">My Daily Sales</span>
      </Link>
    </Button>
  );
}
