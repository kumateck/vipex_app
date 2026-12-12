import { AppText, Button } from '@mobile/components/ui/v2';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import type { useCallCenterAssign } from '../hooks';

type Props = {
  parcel: ParcelSearchRow;
  assign: ReturnType<typeof useCallCenterAssign>;
};

/** Who calls this parcel, with the assign and select buttons for permitted staff. */
export function AssignmentCardActions({ parcel, assign }: Props) {
  const assigned = Boolean(parcel.callCenterAssignedToUserId);
  const selected = assign.selectedIds.has(parcel.id);
  return (
    <>
      <AppText variant="subhead" weight="600">
        {assigned
          ? `Assigned to ${parcel.callCenterAssignedToUserName ?? 'staff'}`
          : 'Not assigned'}
      </AppText>
      {assign.canAssign ? (
        <>
          <Button
            title={assigned ? 'Change assigned staff' : 'Assign to staff'}
            variant="secondary"
            onPress={() => assign.openOne(parcel)}
          />
          <Button
            title={selected ? 'Selected ✓' : 'Select'}
            variant="ghost"
            onPress={() => assign.toggle(parcel.id)}
          />
        </>
      ) : null}
    </>
  );
}
