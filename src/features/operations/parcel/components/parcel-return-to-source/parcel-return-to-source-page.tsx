import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/stores/auth-store';
import { PermissionKeys } from '@/shared/permissions/constants';
import { ListPage } from '@/shared/layout';
import type { SenderReturnRow } from '@/shared/shipments/sender-return';
import { SenderReturnsPanel } from '../../sender-returns';
import { ParcelSuperSearchDetailsDialog } from '../parcel-super-search';

type ReturnView = 'incoming' | 'received' | 'history';
const branchNames = new Map<string, string>();

export function ParcelReturnToSourcePage() {
  const [view, setView] = useState<ReturnView>('incoming');
  const [selected, setSelected] = useState<string | null>(null);
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const permissions = useAuthStore((state) => state.user?.permissions);
  const canReceive =
    permissions?.includes(PermissionKeys.CanReadParcelIncoming) ||
    permissions?.includes(PermissionKeys.CanReadParcelScan);
  const canOpenCashier = Boolean(permissions?.includes(PermissionKeys.CanCreateReceiverPayments));
  const canReconcile = Boolean(permissions?.includes(PermissionKeys.CanReadParcelReconciliation));
  const rowActions = useCallback(
    (row: SenderReturnRow) => (
      <>
        <Button size="sm" variant="outline" onClick={() => setSelected(row.id)}>
          Review Details
        </Button>
        {view === 'received' && row.principalPsw + row.returnFeePsw > 0 && canOpenCashier ? (
          <Button size="sm" variant="outline" asChild>
            <Link
              to={`/parcels/receiver-cashier?senderReturn=${encodeURIComponent(row.bookingCode)}`}
            >
              Open in Receiver Cashier
            </Link>
          </Button>
        ) : null}
        {canReconcile ? (
          <Button size="sm" variant="outline" asChild>
            <Link
              to={`/parcels/reconciliation-cases?search=${encodeURIComponent(row.bookingCode)}`}
            >
              Manage Reconciliation
            </Link>
          </Button>
        ) : null}
      </>
    ),
    [view, canOpenCashier, canReconcile],
  );
  return (
    <ListPage
      title="Returns to Source"
      description="Receive returning parcels here. Complete handover from Waiting for Pickup or Receiver Cashier."
      aboveTable={
        <Tabs
          value={view}
          onValueChange={(value) => {
            if (value === 'incoming' || value === 'received' || value === 'history') setView(value);
          }}
        >
          <TabsList aria-label="Return status">
            <TabsTrigger value="incoming">Awaiting Arrival</TabsTrigger>
            <TabsTrigger value="received">Awaiting Handover</TabsTrigger>
            <TabsTrigger value="history">Delivered to Sender</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      <SenderReturnsPanel
        key={view}
        view={view}
        allowAction={Boolean(canReceive)}
        canAddReturnCharge={Boolean(permissions?.includes(PermissionKeys.CanUpdateParcels))}
        rowActions={rowActions}
      />
      <ParcelSuperSearchDetailsDialog
        parcelId={selected}
        companyId={companyId}
        branchNameById={branchNames}
        onClose={() => setSelected(null)}
        branchId={null}
        canRecordReturn={false}
        onReturnToSource={() => {}}
      />
    </ListPage>
  );
}
