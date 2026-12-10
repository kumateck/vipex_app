/** Bracketed notes such as "(Accra)" are not part of a name's initials. */
const BRACKETED = /\([^)]*\)|\[[^\]]*\]/g;
/** A word counts for initials only if it starts with a letter or digit. */
const STARTS_WITH_LETTER = /^[\p{L}\p{N}]/u;

/** Up to two initials from a name ("Ama Mensah" → "AM", "kofi" → "K", "Esi (QA)" → "E"). */
export function initialsOf(name: string): string {
  const parts = name
    .replace(BRACKETED, ' ')
    .trim()
    .split(/\s+/)
    .filter((part) => STARTS_WITH_LETTER.test(part));
  if (!parts.length) return '?';
  const first = parts[0]!.charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : '';
  return (first + last).toUpperCase();
}

/** A stable index for a name, so a person keeps the same colour everywhere. */
export function toneIndexOf(name: string, count: number): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return count > 0 ? hash % count : 0;
}
