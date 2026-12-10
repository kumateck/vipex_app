/** Placeholder shown for write-only secrets. */
export function secretPlaceholder(isSet: boolean, source?: 'provider' | 'environment' | null) {
  if (!isSet) return 'Not set';
  return source === 'environment'
    ? 'Using server environment value'
    : 'Stored — leave blank to keep';
}
