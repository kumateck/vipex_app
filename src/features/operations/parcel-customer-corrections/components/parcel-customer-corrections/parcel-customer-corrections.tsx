import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PermissionGuard } from '@/components/permissions/permission-guard';
import { PermissionKeys } from '@/shared/permissions/constants';
import { FormPage, FormSection } from '@/shared/layout';
import { useCorrectionLookup } from '../../hooks';
import { CorrectionParcel } from '../correction-parcel';

const permissions = [
  PermissionKeys.CanCorrectParcelCustomers,
  PermissionKeys.CanOverrideParcelCustomerDetails,
];

/** Find a parcel by booking code and correct its customer details (form page template). */
export function ParcelCustomerCorrections() {
  const lookup = useCorrectionLookup();
  // The editor portals its Save button into the fixed action bar.
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);
  return (
    <PermissionGuard
      permissionKey={permissions}
      mode="any"
      fallback={<p role="alert">Customer correction permission is required.</p>}
    >
      <FormPage
        title="Parcel Customer Corrections"
        description="Find a parcel by booking code to correct customer details before handover or delivery confirmation."
        footerNote={lookup.selected ? null : 'Find a parcel to correct its customer details.'}
        footerActions={<div ref={setFooterSlot} className="flex items-center gap-2" />}
      >
        <FormSection title="Find parcel" columns={1}>
          <form className="space-y-2" onSubmit={lookup.find}>
            <Label htmlFor="correction-booking-code">Booking code</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="correction-booking-code"
                value={lookup.bookingCode}
                autoComplete="off"
                maxLength={255}
                placeholder="Enter booking code"
                required
                onChange={(event) => lookup.changeCode(event.target.value)}
              />
              <Button type="submit" disabled={lookup.isFetching || !lookup.bookingCode.trim()}>
                {lookup.isFetching ? 'Finding parcel…' : 'Find parcel'}
              </Button>
            </div>
          </form>
          {lookup.error ? (
            <p role="alert" className="text-destructive text-sm">
              {lookup.error}
            </p>
          ) : null}
          {lookup.parcels.length > 1 ? (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium">
                Select the parcel under this booking
              </legend>
              {lookup.parcels.map((parcel) => (
                <label
                  key={parcel.id}
                  className="flex items-center gap-3 rounded-md border p-3 text-sm"
                >
                  <input
                    type="radio"
                    name="correction-parcel"
                    checked={lookup.selectedId === parcel.id}
                    onChange={() => lookup.setSelectedId(parcel.id)}
                    className="accent-primary"
                  />
                  <span className="break-all">
                    {parcel.trackingCode} · {parcel.parties.receiver?.recordedName}
                  </span>
                </label>
              ))}
            </fieldset>
          ) : null}
        </FormSection>
        {lookup.selected ? (
          <FormSection title="Correction" columns={1}>
            <CorrectionParcel
              key={lookup.selected.id}
              parcel={lookup.selected}
              onSaved={lookup.saved}
              footerSlot={footerSlot}
            />
          </FormSection>
        ) : null}
      </FormPage>
    </PermissionGuard>
  );
}
