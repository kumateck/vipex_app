import type { SelfServiceDraft } from '../types';

const reference = (value: string) => value.trim().toLowerCase().replace(/^#/, '');

const phoneDigits = (value: string) => value.replace(/\D/g, '').replace(/^(?:00)?233(?=\d)/, '0');

// Each parcel is its own booking, including entries from a multiple-receiver form.
// Matches booking codes, sender/receiver names (case-insensitive) and phones (ignoring spaces,
// dashes and other punctuation, so "024 811" finds 0248111128).
export function filterSelfServiceDrafts(drafts: SelfServiceDraft[], search: string) {
  const text = reference(search);
  if (!text) return drafts;
  const digits = /[a-z]/i.test(text) ? '' : phoneDigits(text);
  return drafts.filter((draft) => {
    if (reference(draft.id).includes(text)) return true;
    if (
      draft.senderFullname.toLowerCase().includes(text) ||
      draft.receiverFullname.toLowerCase().includes(text)
    )
      return true;
    if (!digits) return false;
    const phones = [
      draft.senderPhone,
      draft.senderPhone2,
      draft.receiverPhone,
      draft.receiverPhone2,
    ];
    return phones.some((phone) => (phone ? phoneDigits(phone).includes(digits) : false));
  });
}
