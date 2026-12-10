import { StockLevelsTable } from '../components/stock-levels-table';
import { ListPage } from '@/shared/layout';

/** Stock levels (ERP list template). Table, actions and permissions unchanged. */
export function StockLevelsListPage() {
  return (
    <ListPage title="Stock levels" description="Quantities on hand by product and location.">
      <StockLevelsTable />
    </ListPage>
  );
}
