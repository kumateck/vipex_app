/**
 * How long a self-service draft waits for staff. A customer's one-entry booking waits 1 hour
 * (SELF_SERVICE_DRAFT_TTL_MS). Entries saved together from the multiple-receiver form wait longer,
 * because staff complete them one at a time at the counter. Staff see each entry as its own
 * booking either way.
 */
export const SELF_SERVICE_MULTI_ENTRY_TTL_MS = 4 * 60 * 60 * 1000;

/** Opening (claiming) or reopening a draft gives the officer at least this long to complete it. */
export const SELF_SERVICE_CLAIM_HOLD_MS = 2 * 60 * 60 * 1000;

/** Expired drafts are kept this long so staff can find and reopen them, then deleted. */
export const SELF_SERVICE_EXPIRED_RETENTION_DAYS = 7;

/** The later of the draft's own expiry and the claim hold, so a claim never shortens it. */
export function claimedDraftExpiry(currentExpiry: Date, now = Date.now()) {
  return new Date(Math.max(currentExpiry.getTime(), now + SELF_SERVICE_CLAIM_HOLD_MS));
}
