import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { useMergeCustomerPicker } from '../../hooks';

export function MergeCustomerPicker({
  picker,
  name,
  disabled,
  onSelectionChange,
}: {
  picker: ReturnType<typeof useMergeCustomerPicker>;
  name: 'individual' | 'business';
  disabled: boolean;
  onSelectionChange: () => void;
}) {
  const inputId = `merge-${name}-telephone`;
  return (
    <div className="min-w-0 space-y-3">
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSelectionChange();
          picker.search();
        }}
      >
        <Label htmlFor={inputId}>
          {name === 'individual' ? 'Individual customer' : 'Destination business'}
        </Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={inputId}
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{10}"
            required
            value={picker.telephone}
            onChange={(event) => {
              if (picker.customer) onSelectionChange();
              picker.changeTelephone(event.target.value);
            }}
            disabled={disabled}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={disabled || picker.searching || picker.telephone.length !== 10}
          >
            {picker.searching ? 'Searching…' : 'Find customer'}
          </Button>
        </div>
      </form>
      {picker.error ? (
        <p role="alert" className="text-destructive text-sm">
          {picker.error}
        </p>
      ) : null}
      {picker.rows?.length === 0 ? (
        <p role="status" className="text-muted-foreground text-sm">
          No matching {name} customer.
        </p>
      ) : null}
      {picker.rows?.length ? (
        <fieldset className="space-y-2" disabled={disabled}>
          <legend className="sr-only">Select {name} customer</legend>
          {picker.rows.map((row) => (
            <label
              key={row.id}
              className="flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm has-checked:border-primary"
            >
              <input
                type="radio"
                name={name}
                className="mt-1 accent-primary"
                checked={picker.customer?.id === row.id}
                onChange={() => {
                  onSelectionChange();
                  picker.select(row);
                }}
              />
              <span className="min-w-0">
                <span className="block break-words font-medium">{row.fullname}</span>
                <span className="text-muted-foreground block">
                  {[row.telephone, row.telephone2].filter(Boolean).join(' · ')}
                </span>
                {row.bookingMergedIntoId ? (
                  <span className="text-muted-foreground block">Merged for new bookings</span>
                ) : null}
                {row.bookingTelephone ? (
                  <span className="text-muted-foreground block">
                    Booking phones {row.bookingTelephone} · {row.bookingTelephone2}
                  </span>
                ) : null}
              </span>
            </label>
          ))}
        </fieldset>
      ) : null}
    </div>
  );
}
