import { Controller, type Control, type UseFormSetValue } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useLocationBookingPrefix } from '../hooks/use-location-booking-prefix';
import type { Location } from '../types/location.types';
import type { LocationFormValues } from '../types/location-form.types';

export function LocationBookingPrefix({
  control,
  setValue,
  location,
  error,
}: {
  control: Control<LocationFormValues>;
  setValue: UseFormSetValue<LocationFormValues>;
  location?: Partial<Location>;
  error?: string;
}) {
  const state = useLocationBookingPrefix(control, location);
  const { suggestion } = state;
  if (state.locked) {
    return (
      <p className="text-sm">
        Issued booking prefix <strong>{state.currentPrefix}</strong>
      </p>
    );
  }

  const initialPrefix = suggestion?.initialCode
    ? suggestion.branchCode + suggestion.initialCode
    : null;
  const assignedCode = state.currentPrefix?.slice(1);
  const conflicted =
    suggestion?.requestedAvailable === false && (state.migrating || state.code !== assignedCode);
  const example =
    suggestion?.example && state.currentPrefix && !state.migrating && !state.code
      ? state.currentPrefix + suggestion.example.slice(3)
      : suggestion?.example;
  return (
    <Field>
      <FieldLabel htmlFor="location-code">Location code</FieldLabel>
      <Controller
        control={control}
        name="locationCode"
        render={({ field }) => (
          <div className="flex gap-2">
            <Input
              {...field}
              value={field.value ?? ''}
              id="location-code"
              maxLength={2}
              placeholder={assignedCode ?? suggestion?.suggestedCode ?? 'Two letters'}
              onChange={(event) => field.onChange(event.target.value.toUpperCase())}
              aria-invalid={Boolean(error || conflicted)}
            />
            {suggestion?.suggestedCode ? (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setValue('locationCode', suggestion.suggestedCode ?? '', { shouldValidate: true })
                }
              >
                Use {suggestion.suggestedCode}
              </Button>
            ) : null}
          </div>
        )}
      />
      <div className="space-y-1 text-sm text-muted-foreground" aria-live="polite">
        {state.currentPrefix ? (
          <p>
            Current booking prefix <strong>{state.currentPrefix}</strong>
          </p>
        ) : null}
        {initialPrefix && !suggestion?.initialAvailable && initialPrefix !== state.currentPrefix ? (
          <p>{initialPrefix} is assigned or permanently reserved.</p>
        ) : null}
        {example && !conflicted ? (
          <>
            {example.slice(0, 3) !== state.currentPrefix ? (
              <p>
                Booking prefix <strong>{example.slice(0, 3)}</strong>
              </p>
            ) : null}
            <p>
              Example booking code <strong>{example}</strong>
            </p>
          </>
        ) : null}
        {suggestion?.requiresApproval && !state.code ? (
          <p>Choose and approve an available location code.</p>
        ) : null}
        {state.awaitingSuggestion ? <p>Checking prefix availability…</p> : null}
        {state.suggestionFailed ? <p>Prefix availability could not be checked.</p> : null}
        {conflicted || error ? (
          <p role="alert" className="text-destructive">
            {error ?? 'This prefix is assigned or permanently reserved.'}
          </p>
        ) : null}
      </div>
      {state.migrating ? (
        <Controller
          control={control}
          name="migrateBookingPrefix"
          render={({ field }) => (
            <Field orientation="horizontal" className="gap-3">
              <Checkbox
                id="migrate-booking-prefix"
                checked={field.value ?? false}
                onCheckedChange={(value) => field.onChange(value === true)}
              />
              <FieldLabel htmlFor="migrate-booking-prefix">
                Approve a new prefix for the renamed branch
              </FieldLabel>
            </Field>
          )}
        />
      ) : null}
    </Field>
  );
}
