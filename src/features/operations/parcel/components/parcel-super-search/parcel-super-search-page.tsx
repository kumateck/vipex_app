import { useState } from 'react';
import { ListPage } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { PermissionKeys } from '@/shared/permissions/constants';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { PaymentStatusLegend } from '../parcel-processed-consignment/payment-status-legend';
import { ParcelSuperSearchDetailsDialog } from './parcel-super-search-details-dialog';
import { ParcelSuperSearchTable } from './parcel-super-search-table';
import { ReturnToSourceDialog } from './return-to-source-dialog';
import { useParcelSuperSearch } from './use-parcel-super-search';

export function ParcelSuperSearchPage() {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;

  const search = useParcelSuperSearch(companyId);
  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(null);
  const [returningParcel, setReturningParcel] = useState<{
    id: string;
    bookingCode: string;
    sourceName: string;
  } | null>(null);

  const selectedParcelRow: ParcelSearchRow | undefined = selectedParcelId
    ? search.rowById.get(selectedParcelId)
    : undefined;

  return (
    <ListPage
      title="All Parcels Super Search"
      description="Search by sender/receiver name or phone, booking code, or tracking code."
      actions={<PaymentStatusLegend />}
    >
      <ParcelSuperSearchTable search={search} onViewDetails={setSelectedParcelId} />

      <ParcelSuperSearchDetailsDialog
        allowReceivingOfficeEdit
        parcelId={selectedParcelId}
        companyId={companyId}
        branchNameById={search.branchNameById}
        selectedParcelRow={selectedParcelRow}
        onClose={() => setSelectedParcelId(null)}
        branchId={branchId}
        showReturnAvailability
        canRecordReturn={(user?.permissions ?? []).includes(PermissionKeys.CanUpdateParcels)}
        onReturnToSource={(parcel) => {
          setSelectedParcelId(null);
          setReturningParcel(parcel);
        }}
      />
      <ReturnToSourceDialog parcel={returningParcel} onClose={() => setReturningParcel(null)} />
    </ListPage>
  );
}
