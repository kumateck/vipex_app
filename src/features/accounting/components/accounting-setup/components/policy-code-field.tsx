import { useFormContext, useWatch } from 'react-hook-form';
import { CreatableCombobox } from '@/components/ui/creatable-combobox';
import { Label } from '@/components/ui/label';
import type { PolicyCodeOption } from '../types/accounting-setup.types';
import { getPolicyTemplate } from '../utils/accounting-setup-utils';
import { applyPolicyCodeChange } from '../utils/policy-code-change';
import type { PolicyFormValues } from '../utils/setup-form-values';

/** Policy code picker; choosing a standard code applies that policy's defaults. */
export function PolicyCodeField({
  options,
  onCreate,
}: {
  options: PolicyCodeOption[];
  onCreate: (input: string) => Promise<PolicyCodeOption>;
}) {
  const form = useFormContext<PolicyFormValues>();
  const policyCode = useWatch({ control: form.control, name: 'policyCode' });
  const template = getPolicyTemplate(policyCode);

  return (
    <div className="space-y-2 md:max-w-md">
      <Label htmlFor="policy-code">Policy Code</Label>
      <CreatableCombobox
        value={policyCode}
        onChange={(value, selectedOption) => {
          const next = applyPolicyCodeChange(form.getValues(), value, selectedOption);
          for (const [key, nextValue] of Object.entries(next)) {
            form.setValue(key as keyof PolicyFormValues, nextValue, { shouldDirty: true });
          }
        }}
        getLabel={(item) => item.label}
        getValue={(item) => item.value}
        options={options}
        allowCreate
        onCreate={onCreate}
        placeholder="Select policy code"
        searchPlaceholder="Search policy code..."
      />
      <p className="text-muted-foreground text-xs">
        {template?.description ?? 'Select a standard policy code to auto-apply intended defaults.'}
      </p>
    </div>
  );
}
