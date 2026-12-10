/** A colleague you may ring in a conference call (same scope as group invitations). */
export type ConferenceInvitee = {
  userId: string;
  name: string;
  branchName: string | null;
  locationName: string | null;
};
