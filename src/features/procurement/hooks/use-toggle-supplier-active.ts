import { useCallback } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import {
  useUpdateProcurementSupplierMutation,
  type ProcurementSupplier,
} from '../api/procurement.api';

/** Activates or deactivates a supplier with the same messages as before. */
export function useToggleSupplierActive() {
  const [updateSupplier, { isLoading }] = useUpdateProcurementSupplierMutation();
  const toggle = useCallback(
    async (supplier: ProcurementSupplier) => {
      try {
        await updateSupplier({ id: supplier.id, body: { isActive: !supplier.isActive } }).unwrap();
        toast.success(supplier.isActive ? 'Supplier deactivated' : 'Supplier activated');
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Failed to update supplier status');
      }
    },
    [updateSupplier],
  );
  return { toggle, updating: isLoading };
}
