import { Text } from 'react-native';
import { AppButton, AppCard } from '@mobile/components/ui/mobile';
import { useAuth } from '@mobile/providers/auth-provider';
import { PermissionKeys } from '@/shared/permissions/constants';
import { getReturnToSourceUnavailableReason } from '@/shared/shipments/return-to-source';
import type { ParcelFullDetails } from '@mobile/types/parcels';
import { ParcelReturnDialog } from '../dialogs/parcel-return-dialog';
import { useParcelReturn } from '../hooks/use-parcel-return';

export function ParcelReturnActions({
  parcel,
  onSaved,
}: {
  parcel: ParcelFullDetails['parcel'];
  onSaved: () => void;
}) {
  const { session } = useAuth();
  const branchId = session.user?.branch?.id ?? session.user?.branchId ?? null;
  const state = useParcelReturn(parcel.id, onSaved);
  const canReturn = !getReturnToSourceUnavailableReason(
    { ...parcel, isDeleted: Boolean(parcel.isDeleted) },
    branchId,
    Boolean(session.user?.permissions?.includes(PermissionKeys.CanUpdateParcels)),
  );
  const canPrint =
    parcel.returnTag &&
    !parcel.isDeleted &&
    (branchId === parcel.sourceId || branchId === parcel.destinationId);

  if (!canReturn && !canPrint) return null;
  return (
    <AppCard>
      {canReturn ? (
        <>
          <AppButton
            title="Return to source"
            variant="secondary"
            onPress={() => state.setEditing(true)}
          />
          {state.editing ? <ParcelReturnDialog state={state} /> : null}
        </>
      ) : null}
      {canPrint ? (
        <>
          <Text selectable>{parcel.returnTag}</Text>
          <AppButton
            title="Print return sticker"
            variant="secondary"
            disabled={state.busy}
            loading={state.busy}
            onPress={() => void state.print()}
          />
        </>
      ) : null}
    </AppCard>
  );
}
