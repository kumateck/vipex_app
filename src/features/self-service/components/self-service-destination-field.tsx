import type { Control } from 'react-hook-form';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { sanitizeString } from '@/lib/utils';
import { useListSelfServiceDestinationBranchesQuery } from '../api/self-service-public.api';
import type { SelfServiceBookingFormValues } from '../types/self-service-form.types';
import {
  SELF_SERVICE_LABEL_CLASS,
  SELF_SERVICE_SELECT_CONTENT_CLASS,
  SELF_SERVICE_SELECT_TRIGGER_CLASS,
} from '../utils';

type SelfServiceDestinationFieldProps = {
  control: Control<SelfServiceBookingFormValues>;
  branchId: string;
  sessionToken: string;
};

/** Destination branch picker shared by the single-receiver step and the receiver editor. */
export function SelfServiceDestinationField({
  control,
  branchId,
  sessionToken,
}: SelfServiceDestinationFieldProps) {
  const { data: branchOptions = [], isLoading: isLoadingBranches } =
    useListSelfServiceDestinationBranchesQuery(
      { sourceBranchId: branchId, sessionToken },
      { skip: !branchId || !sessionToken },
    );

  return (
    <FormField
      control={control}
      name="destinationBranchId"
      rules={{ required: 'Select a destination branch' }}
      render={({ field }) => (
        <FormItem>
          <FormLabel className={SELF_SERVICE_LABEL_CLASS}>Destination branch</FormLabel>
          <FormControl>
            <SearchableSelect
              value={sanitizeString(field.value)}
              onValueChange={field.onChange}
              isLoading={isLoadingBranches}
              placeholder="Select destination"
              searchPlaceholder="Search branch..."
              className={SELF_SERVICE_SELECT_CONTENT_CLASS}
              triggerClassName={SELF_SERVICE_SELECT_TRIGGER_CLASS}
              options={branchOptions.map((branch) => ({ value: branch.id, label: branch.name }))}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
