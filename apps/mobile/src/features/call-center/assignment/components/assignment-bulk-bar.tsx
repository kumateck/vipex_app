import { Button } from '@mobile/components/ui/v2';
import type { useCallCenterAssign } from '../hooks';

export function AssignmentBulkBar({
  assign,
  hasParcels,
}: {
  assign: ReturnType<typeof useCallCenterAssign>;
  hasParcels: boolean;
}) {
  if (!assign.canAssign || !hasParcels) return null;
  return (
    <>
      <Button
        title={assign.allSelected ? 'Clear selection' : 'Select all on this page'}
        variant="secondary"
        onPress={assign.toggleAll}
      />
      {assign.selectedCount ? (
        <Button title={`Assign selected (${assign.selectedCount})`} onPress={assign.openSelected} />
      ) : null}
    </>
  );
}
