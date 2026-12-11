import { InventoryFieldsFormPage } from '../../shared';
import { useReplenishmentProposalForm } from '../hooks/use-inventory-admin-forms';
import { REPLENISHMENT_PROPOSAL_FIELDS } from '../utils/replenishment-proposal-form';

const BACK = { to: '/inventory/replenishment-proposals', label: 'Replenishment proposals' };

/** Generate a replenishment proposal, built from the shared form builder. */
export function InventoryReplenishmentProposalCreatePage() {
  const proposal = useReplenishmentProposalForm();
  return (
    <InventoryFieldsFormPage
      {...proposal}
      fields={REPLENISHMENT_PROPOSAL_FIELDS}
      title="Generate replenishment proposal"
      back={BACK}
      sectionTitle="Proposal"
      submitLabel="Generate"
    />
  );
}
