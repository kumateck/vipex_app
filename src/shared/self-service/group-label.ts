type GroupedDraft = {
  groupId?: string | null;
  groupPosition?: number | null;
  groupSize?: number | null;
};

/** Short code staff and customers read aloud for a multiple-receiver submission, e.g. "4K7Q9A2B". */
export function formatSelfServiceGroupCode(groupId: string): string {
  return groupId.replace(/-/g, '').slice(0, 8).toUpperCase();
}

/** "Group 4K7Q9A2B · 1 of 4" for a grouped draft, or null for a single draft. */
export function formatSelfServiceGroupLabel(draft: GroupedDraft): string | null {
  if (!draft.groupId || !draft.groupPosition || !draft.groupSize) return null;
  return `Group ${formatSelfServiceGroupCode(draft.groupId)} · ${draft.groupPosition} of ${draft.groupSize}`;
}
