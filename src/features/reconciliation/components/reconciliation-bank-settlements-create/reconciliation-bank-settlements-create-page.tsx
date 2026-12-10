import { useSettlementCreateForm } from '../../hooks/use-reconciliation-create-forms';
import { ReconciliationCreateForm } from '../reconciliation-shared/reconciliation-create-form';

export function ReconciliationBankSettlementsCreatePage() {
  const page = useSettlementCreateForm();
  return (
    <ReconciliationCreateForm
      title="Create bank settlement"
      description="Record cash banked for a branch against the expected amount. It then waits for approval."
      back={{ to: '/reconciliation/bank-settlements', label: 'Bank settlements' }}
      section="Settlement"
      submitLabel="Save settlement"
      page={page}
    />
  );
}
