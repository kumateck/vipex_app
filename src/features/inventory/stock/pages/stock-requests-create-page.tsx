import { StockRequestForm } from '../components/stock-request-form';
import { useCreateStockRequestAction } from '../hooks/use-stock-actions';

export function StockRequestsCreatePage() {
  const { onSubmit, isSubmitting } = useCreateStockRequestAction();

  return <StockRequestForm onSubmit={onSubmit} isSubmitting={isSubmitting} />;
}
