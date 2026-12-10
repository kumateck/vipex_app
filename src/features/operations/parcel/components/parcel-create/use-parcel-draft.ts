import { useFormState, type Control } from 'react-hook-form';
import type { ParcelBookingFormValues } from './parcel-form.types';

/** Parcel fields the form fills in by itself (from the sender lookup or the chosen location). */
const DERIVED_FIELDS = new Set(['relatedStaffId', 'destinationLocationName']);

/** True when a dirty-fields entry for one parcel includes something a person typed or chose. */
export function hasTypedParcelField(dirty: Record<string, unknown> | undefined): boolean {
  if (!dirty) return false;
  return Object.entries(dirty).some(([key, value]) => !DERIVED_FIELDS.has(key) && Boolean(value));
}

/**
 * Whether the booking has parcel work that would be lost. The sender is ignored on purpose: the
 * sender lookup keeps the last sender after a save or Cancel, which alone is not unsaved work.
 */
export function useParcelDraft(control: Control<ParcelBookingFormValues>) {
  const { dirtyFields } = useFormState({ control, name: 'parcels' });
  const parcels = dirtyFields.parcels as Array<Record<string, unknown> | undefined> | undefined;
  return Array.isArray(parcels) && parcels.some(hasTypedParcelField);
}
