import { useSessionCreateForm } from '../../hooks/use-reconciliation-create-forms';
import { ReconciliationCreateForm } from '../reconciliation-shared/reconciliation-create-form';

export function ReconciliationSessionsCreatePage() {
  const page = useSessionCreateForm();
  return (
    <ReconciliationCreateForm
      title="Create reconciliation session"
      description="Record a cashier's counted cash against the expected amount for a branch."
      back={{ to: '/reconciliation/sessions', label: 'Reconciliation sessions' }}
      section="Cash count"
      submitLabel="Save session"
      page={page}
    />
  );
}
