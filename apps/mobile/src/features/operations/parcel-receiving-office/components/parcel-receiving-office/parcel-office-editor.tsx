import type { ParcelFullDetails } from '@mobile/types/parcels';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import { useParcelOfficeEditor } from '../../hooks';
import { ReceivingOfficeField } from './receiving-office-field';

export function ParcelOfficeEditor({
  parcel,
  onSaved,
}: {
  parcel: ParcelFullDetails['parcel'];
  onSaved: () => void;
}) {
  const { assignment, office, save, saving } = useParcelOfficeEditor(parcel, onSaved);
  if (!assignment) return null;

  return (
    <Card>
      {assignment.historical ? (
        <AppText variant="footnote" weight="600" tone="muted">
          Recorded receiving office: {parcel.recordedReceivingOfficeName}
        </AppText>
      ) : null}
      <ReceivingOfficeField {...office} disabled={saving} />
      {office.options.length ? (
        <Button
          title={saving ? 'Saving…' : 'Save office'}
          variant="secondary"
          disabled={
            saving || office.isError || !office.officeId || office.officeId === assignment.officeId
          }
          onPress={() => void save()}
        />
      ) : null}
      {!office.options.length && !office.isLoading && !office.isError ? (
        <AppText variant="footnote" weight="600" tone="muted">
          No receiving offices at this pickup location.
        </AppText>
      ) : null}
    </Card>
  );
}
