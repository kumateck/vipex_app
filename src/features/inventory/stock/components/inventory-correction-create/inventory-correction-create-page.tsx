import { InventoryFieldsFormPage } from '../../../shared';
import { useInventoryCorrectionForm } from '../../hooks/use-inventory-admin-forms';
import { INVENTORY_CORRECTION_FIELDS } from '../../utils/inventory-correction-form';

const BACK = { to: '/inventory/audit/journal', label: 'Audit journal' };

/** New inventory correction, built from the shared form builder. */
export function InventoryCorrectionCreatePage() {
  const correction = useInventoryCorrectionForm();
  return (
    <InventoryFieldsFormPage
      {...correction}
      fields={INVENTORY_CORRECTION_FIELDS}
      title="New inventory correction"
      back={BACK}
      sectionTitle="Correction"
      submitLabel="Post Correction"
    />
  );
}
