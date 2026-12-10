import type { PolicyCodeOption } from '../types/accounting-setup.types';
import { ALL_FUNDING_SOURCES, isManualJournalPolicyCode } from './accounting-setup-utils';
import type { PolicyFormValues } from './setup-form-values';

/**
 * Values after a policy code is picked: a standard code fills its default name (unless the user
 * typed one) and funding scope; manual journal codes cover all funding sources; other codes
 * always auto-authorize below the threshold.
 */
export function applyPolicyCodeChange(
  current: PolicyFormValues,
  value: string,
  selectedOption: PolicyCodeOption | undefined,
): Partial<PolicyFormValues> {
  const isManual = isManualJournalPolicyCode(value);
  return {
    policyCode: value.trim().toUpperCase(),
    name:
      selectedOption && (!current.name.trim() || current.name === current.policyCode)
        ? selectedOption.defaultName
        : current.name,
    appliesToFundingSource: selectedOption
      ? selectedOption.defaultFundingScope
      : isManual
        ? ALL_FUNDING_SOURCES
        : current.appliesToFundingSource,
    autoAuthorizeBelowThreshold: isManual ? current.autoAuthorizeBelowThreshold : 'true',
  };
}
