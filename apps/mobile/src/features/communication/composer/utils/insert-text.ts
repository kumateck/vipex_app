/** Inserts text at the cursor (or over the selection) and returns where the cursor goes next. */
export function insertAtSelection(
  text: string,
  selection: { start: number; end: number },
  insert: string,
) {
  const start = Math.max(0, Math.min(selection.start, text.length));
  const end = Math.max(start, Math.min(selection.end, text.length));
  const next = text.slice(0, start) + insert + text.slice(end);
  const cursor = start + insert.length;
  return { text: next, selection: { start: cursor, end: cursor } };
}

/** The longest message the composer accepts, so a pasted document cannot freeze the input. */
export const MAX_MESSAGE_LENGTH = 4000;
