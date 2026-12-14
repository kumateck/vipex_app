import type { CustomerBookingMergeInput, MergeCustomer } from '@/shared/customers/booking-merge';
import { CustomerType } from '@/db/schemas/enums';
import { BadRequest, Conflict } from '@/server/utils/http-error';

export function validateBookingMerge(
  input: CustomerBookingMergeInput,
  source: MergeCustomer,
  target: MergeCustomer,
) {
  if (source.id === target.id) throw BadRequest('Select two different customers');
  if (
    source.customerType !== CustomerType.INDIVIDUAL ||
    target.customerType !== CustomerType.BUSINESS
  ) {
    throw BadRequest('Select an individual as the source and a business as the destination');
  }
  if (source.version !== input.sourceVersion || target.version !== input.targetVersion) {
    throw Conflict('A profile changed. Look up both customers again.');
  }
  if (
    [source, target].some((customer) => customer.bookingMergedIntoId || customer.bookingTelephone)
  ) {
    throw Conflict('One of the selected customers already has a booking merge');
  }

  const phones = [input.telephone, input.telephone2];
  if (phones.some((phone) => !/^\d{10}$/.test(phone)) || input.telephone === input.telephone2) {
    throw BadRequest('Choose two different ten-digit phone numbers');
  }
  const sourcePhones = [source.telephone, source.telephone2].filter(Boolean);
  const targetPhones = [target.telephone, target.telephone2].filter(Boolean);
  const saved = new Set([...sourcePhones, ...targetPhones]);
  if (
    !sourcePhones.length ||
    !targetPhones.length ||
    saved.size !== 2 ||
    phones.some((phone) => !saved.has(phone))
  ) {
    throw BadRequest(
      'Both profiles must have a phone and the two slots must retain all saved numbers',
    );
  }
  const reason = input.reason.trim();
  if (reason.length < 5 || reason.length > 1000) {
    throw BadRequest('Enter a reason between 5 and 1,000 characters');
  }
  return reason;
}
