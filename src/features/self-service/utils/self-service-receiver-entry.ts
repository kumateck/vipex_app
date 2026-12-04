import { normalizePhoneDigits } from '@/lib/phone';
import { sanitizeNumber, sanitizeString } from '@/lib/utils';
import type { SelfServiceDraftContact } from '../api/self-service-public.api';
import type {
  SelfServiceBookingFormValues,
  SelfServiceContactFormValues,
  SelfServiceReceiverEntry,
} from '../types/self-service-form.types';

export const createEmptyReceiverEntry = (): SelfServiceReceiverEntry => ({
  receiver: { fullname: '', phone: '', phone2: '', customerId: '' },
  destinationBranchId: '',
  parcelContent: '',
  parcelValue: '',
});

/** Copies the receiver, destination and parcel fields currently in the form. */
export function readReceiverEntry(values: SelfServiceBookingFormValues): SelfServiceReceiverEntry {
  return {
    receiver: { ...values.receiver },
    destinationBranchId: values.destinationBranchId,
    parcelContent: values.parcelContent,
    parcelValue: values.parcelValue,
  };
}

/** Form values with `entry` loaded into the receiver, destination and parcel fields. */
export function withReceiverEntry(
  values: SelfServiceBookingFormValues,
  entry: SelfServiceReceiverEntry,
): SelfServiceBookingFormValues {
  return { ...values, ...entry, receiver: { ...entry.receiver } };
}

export function toDraftContact(contact: SelfServiceContactFormValues): SelfServiceDraftContact {
  return {
    fullname: contact.fullname.trim(),
    phone: normalizePhoneDigits(contact.phone),
    phone2: contact.phone2 ? normalizePhoneDigits(contact.phone2) : null,
    customerId: contact.customerId || null,
  };
}

export function toParcelValueCedis(value: string) {
  return sanitizeNumber(sanitizeString(value).replace(/,/g, ''));
}

/** The receivers payload of a multiple-receiver submission, in list order. */
export function toGroupReceivers(entries: SelfServiceReceiverEntry[]) {
  return entries.map((entry) => ({
    receiver: toDraftContact(entry.receiver),
    destinationBranchId: entry.destinationBranchId,
    parcelContent: entry.parcelContent.trim(),
    parcelValueCedis: toParcelValueCedis(entry.parcelValue),
  }));
}

/** 1-based position of another entry with the same receiver phone, if any. */
export function findDuplicateReceiver(
  entries: SelfServiceReceiverEntry[],
  phone: string,
  editingIndex: number | null,
): number | null {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return null;
  const index = entries.findIndex(
    (entry, position) =>
      position !== editingIndex && normalizePhoneDigits(entry.receiver.phone) === digits,
  );
  return index < 0 ? null : index + 1;
}
