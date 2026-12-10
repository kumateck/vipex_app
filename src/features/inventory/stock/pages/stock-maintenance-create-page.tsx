import { StockMaintenanceForm } from '../components/stock-maintenance-form';
import { useCreateStockMaintenanceAction } from '../hooks/use-stock-actions';

export function StockMaintenanceCreatePage() {
  const { onSubmit, isSubmitting } = useCreateStockMaintenanceAction();

  return <StockMaintenanceForm onSubmit={onSubmit} isSubmitting={isSubmitting} />;
}
