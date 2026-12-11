import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/stores/auth-store';
import { PermissionKeys } from '@/shared/permissions/constants';
import { ListPage } from '@/shared/layout';
import type { RowMenuAction } from '@/shared/datatable';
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
  const navigate = useNavigate();
  const rowActions = useCallback(
    (row: SenderReturnRow): RowMenuAction[] => [
      { label: 'Review Details', onSelect: () => setSelected(row.id) },
      {
        label: 'Open in Receiver Cashier',
        hidden: !(view === 'received' && row.principalPsw + row.returnFeePsw > 0 && canOpenCashier),
        onSelect: () =>
          navigate(`/parcels/receiver-cashier?senderReturn=${encodeURIComponent(row.bookingCode)}`),
      },
      {
        label: 'Manage Reconciliation',
        hidden: !canReconcile,
        onSelect: () =>
          navigate(`/parcels/reconciliation-cases?search=${encodeURIComponent(row.bookingCode)}`),
      },
    ],
    [view, canOpenCashier, canReconcile, navigate],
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
