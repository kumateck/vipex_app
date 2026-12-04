import { BadRequest, NotFound } from '@/server/utils/http-error';
import { toPesewas } from '@/server/utils/gh-money';
import { getBranchRepo } from '@/server/features/branches/repository';
import { BranchType } from '@/db/schemas/enums';
import type { PublicDraftContact } from './public-draft.types';

const PHONE_DIGITS = 10;

export function normalizeDraftPhone(value: string): string {
  return value.trim().replace(/[()\-\s]/g, '');
}

/** Loads the QR branch and rejects deleted branches and head office. */
export async function getSelfServiceBookingBranch(branchId: string) {
  const branch = await getBranchRepo(branchId);
  if (!branch || branch.isDeleted) throw NotFound('Branch not found');
  if (branch.type === BranchType.HEADOFFICE) {
    throw BadRequest('Self-service booking is not available for this branch');
  }
  return branch;
}

/**
 * Trims and checks a sender or receiver; `label` names the party in error messages.
 * The single-receiver form has always checked only the receiver phone's length, so it passes
 * `digitsOnly: false` for the receiver to keep accepting what it accepted before.
 */
export function normalizeDraftContact(
  contact: PublicDraftContact,
  label: string,
  { digitsOnly = true }: { digitsOnly?: boolean } = {},
) {
  const fullname = contact.fullname.trim();
  const phone = normalizeDraftPhone(contact.phone);
  const phone2 = contact.phone2 ? normalizeDraftPhone(contact.phone2) : null;
  const validPhone = digitsOnly ? /^\d{10}$/.test(phone) : phone.length === PHONE_DIGITS;
  if (!fullname || !validPhone) {
    throw BadRequest(`A valid ${label} name and ${PHONE_DIGITS}-digit phone number are required`);
  }
  if (phone2 && phone2.length !== PHONE_DIGITS) {
    const party = label.charAt(0).toUpperCase() + label.slice(1);
    throw BadRequest(`${party} alternate phone must be ${PHONE_DIGITS} digits`);
  }
  return { fullname, phone, phone2, customerId: contact.customerId ?? null };
}

/** Checks the customer's parcel description and declared value; returns stored values. */
export function normalizeDraftParcel(parcelContent: string, parcelValueCedis: number | string) {
  const content = parcelContent.trim();
  if (!content) throw BadRequest('Parcel content is required');
  const valuePsw = Number(toPesewas(parcelValueCedis ?? 0));
  if (!Number.isFinite(valuePsw) || valuePsw < 0) throw BadRequest('Enter a valid parcel value');
  return { parcelContent: content, parcelValuePsw: valuePsw };
}
