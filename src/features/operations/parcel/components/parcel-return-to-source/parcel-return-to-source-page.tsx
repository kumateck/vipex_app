import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/stores/auth-store';
import { PermissionKeys } from '@/shared/permissions/constants';
import { SenderReturnsPanel } from '../../sender-returns';
import { ParcelSuperSearchDetailsDialog } from '../parcel-super-search';

const branchNames = new Map<string, string>();

export function ParcelReturnToSourcePage() {
  const [view, setView] = useState<'incoming' | 'received' | 'history'>('incoming');
  const [selected, setSelected] = useState<string | null>(null);
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const permissions = useAuthStore((state) => state.user?.permissions);
  const canReceive =
    permissions?.includes(PermissionKeys.CanReadParcelIncoming) ||
    permissions?.includes(PermissionKeys.CanReadParcelScan);
  return (
    <div className="w-full p-4">
      <Card>
        <CardHeader>
          <CardTitle>Returns to Source</CardTitle>
          <CardDescription>
            Receive returning parcels here. Complete handover from Waiting for Pickup or Receiver
            Cashier.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs
            value={view}
            onValueChange={(value) => {
              if (value === 'incoming' || value === 'received' || value === 'history')
                setView(value);
            }}
          >
            <TabsList aria-label="Return status">
              <TabsTrigger value="incoming">Awaiting Arrival</TabsTrigger>
              <TabsTrigger value="received">Awaiting Handover</TabsTrigger>
              <TabsTrigger value="history">Delivered to Sender</TabsTrigger>
            </TabsList>
          </Tabs>
          <SenderReturnsPanel
            key={view}
            view={view}
            allowAction={Boolean(canReceive)}
            canAddReturnCharge={Boolean(permissions?.includes(PermissionKeys.CanUpdateParcels))}
            rowActions={(row) => (
              <>
                <Button size="sm" variant="outline" onClick={() => setSelected(row.id)}>
                  Review Details
                </Button>
                {view === 'received' &&
                row.principalPsw + row.returnFeePsw > 0 &&
                permissions?.includes(PermissionKeys.CanCreateReceiverPayments) ? (
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      to={`/parcels/receiver-cashier?senderReturn=${encodeURIComponent(row.bookingCode)}`}
                    >
                      Open in Receiver Cashier
                    </Link>
                  </Button>
                ) : null}
                {permissions?.includes(PermissionKeys.CanReadParcelReconciliation) ? (
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      to={`/parcels/reconciliation-cases?search=${encodeURIComponent(row.bookingCode)}`}
                    >
                      Manage Reconciliation
                    </Link>
                  </Button>
                ) : null}
              </>
            )}
          />
        </CardContent>
      </Card>
      <ParcelSuperSearchDetailsDialog
        parcelId={selected}
        companyId={companyId}
        branchNameById={branchNames}
        onClose={() => setSelected(null)}
        branchId={null}
        canRecordReturn={false}
        onReturnToSource={() => {}}
      />
    </div>
  );
}
