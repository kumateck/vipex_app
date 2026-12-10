import { useAppearance } from '@mobile/providers/appearance-provider';
import { AppText, Button, SelectField } from '@mobile/components/ui/v2';
import { mobileTextStyles } from '@mobile/theme/layout';
import { Text } from 'react-native';
import { customerTypeLabel } from '@/shared/customers/customer-types';
import type { useParcelChargeExemption } from '../../hooks';

export function ParcelExemptionFields({
  exemption,
}: {
  exemption: ReturnType<typeof useParcelChargeExemption>;
}) {
  const { theme } = useAppearance();
  if (exemption.exemptionType == null) return null;
  return (
    <>
      <AppText variant="footnote" weight="600" tone="muted">
        {customerTypeLabel(exemption.exemptionType)} — Exempt · GHS 0.00
      </AppText>
      <Text style={[mobileTextStyles.subhead, { color: theme.colors.textMuted }]}>
        Exempt from every charge, including storage and delivery fees.
      </Text>
      {exemption.exemptionType === 5 ? (
        <>
          <SelectField
            label="Receiving staff (required)"
            value={exemption.relatedStaffId}
            onChange={exemption.setStaffId}
            options={exemption.options}
            loading={exemption.loading}
            placeholder="Select receiving staff"
            searchPlaceholder="Search staff..."
          />
          <Text style={[mobileTextStyles.subhead, { color: theme.colors.textMuted }]}>
            The receiver can use the office number. Select the actual staff member receiving this
            parcel.
          </Text>
          {!exemption.loading && !exemption.failed && !exemption.options.length ? (
            <AppText variant="footnote" weight="600" tone="muted">
              No active staff found. Select a destination branch with active staff.
            </AppText>
          ) : null}
          {exemption.failed ? (
            <Button title="Retry receiving staff" variant="ghost" onPress={exemption.retry} />
          ) : null}
        </>
      ) : null}
    </>
  );
}
