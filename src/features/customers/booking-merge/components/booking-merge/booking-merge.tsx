import { PermissionGuard } from '@/components/permissions/permission-guard';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PermissionKeys } from '@/shared/permissions/constants';
import { FormPage, FormSection } from '@/shared/layout';
import { CustomerType } from '@/db/schemas/enum-groups/customers';
import { useBookingMerge, useMergeCustomerPicker } from '../../hooks';
import { MergeCustomerPicker } from '../customer-picker';

export function CustomerBookingMergePage() {
  return (
    <PermissionGuard
      permissionKey={PermissionKeys.CanMergeCustomers}
      fallback={<p role="alert">Customer merge permission is required.</p>}
    >
      <BookingMergeForm />
    </PermissionGuard>
  );
}

function BookingMergeForm() {
  const source = useMergeCustomerPicker(CustomerType.INDIVIDUAL);
  const target = useMergeCustomerPicker(CustomerType.BUSINESS);
  const merge = useBookingMerge(source.customer, target.customer);
  const selected = source.customer && target.customer;
  const locked = merge.saving || !!merge.result;
  return (
    <FormPage
      title="Merge Customers"
      description="Use an individual’s number on an existing business account for future bookings. Existing parcels, payments and balances stay with their original accounts."
      footerActions={
        merge.result ? (
          <Button
            onClick={() => {
              merge.reset();
              source.changeTelephone('');
              target.changeTelephone('');
            }}
          >
            Start another merge
          </Button>
        ) : (
          <Button type="submit" form="customer-booking-merge" disabled={!merge.canSave}>
            {merge.saving ? 'Saving…' : 'Merge for future bookings'}
          </Button>
        )
      }
    >
      <FormSection title="Find both profiles" columns={2}>
        <MergeCustomerPicker
          picker={source}
          name="individual"
          disabled={locked}
          onSelectionChange={merge.reset}
        />
        <MergeCustomerPicker
          picker={target}
          name="business"
          disabled={locked}
          onSelectionChange={merge.reset}
        />
      </FormSection>
      {merge.result ? (
        <FormSection title="Merge complete" columns={1}>
          <p role="status" className="text-sm">
            Either number now finds <strong>{merge.result.fullname}</strong> for new bookings.
            Primary <strong>{merge.result.telephone}</strong> · Secondary{' '}
            <strong>{merge.result.telephone2}</strong>
          </p>
        </FormSection>
      ) : selected ? (
        <FormSection title="Review future booking details" columns={1}>
          <form
            id="customer-booking-merge"
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void merge.save();
            }}
          >
            <p className="text-sm">
              New bookings will use <strong>{target.customer?.fullname}</strong>.
            </p>
            {merge.issue ? (
              <p role="alert" className="text-destructive text-sm">
                {merge.issue}
              </p>
            ) : (
              <fieldset className="space-y-3" disabled={merge.saving}>
                <legend className="mb-2 text-sm font-medium">Choose the primary phone</legend>
                <div className="flex flex-wrap gap-2">
                  {merge.options.map((phone) => (
                    <label
                      key={phone}
                      className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm has-checked:border-primary"
                    >
                      <input
                        type="radio"
                        name="primary-phone"
                        required
                        className="accent-primary"
                        checked={merge.primary === phone}
                        onChange={() => merge.setPrimaryChoice(phone)}
                      />
                      {phone}
                    </label>
                  ))}
                </div>
                {merge.secondary ? (
                  <p className="text-muted-foreground text-sm">Secondary phone {merge.secondary}</p>
                ) : null}
                <div className="space-y-2">
                  <Label htmlFor="booking-merge-reason">Reason</Label>
                  <Textarea
                    id="booking-merge-reason"
                    minLength={5}
                    maxLength={1000}
                    rows={3}
                    required
                    value={merge.reason}
                    onChange={(event) => merge.setReason(event.target.value)}
                  />
                </div>
              </fieldset>
            )}
            {merge.error ? (
              <p role="alert" className="text-destructive text-sm">
                {merge.error}
              </p>
            ) : null}
          </form>
        </FormSection>
      ) : null}
    </FormPage>
  );
}
