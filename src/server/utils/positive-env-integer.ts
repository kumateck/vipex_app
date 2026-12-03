export function positiveEnvInteger(
  values: Record<string, string | undefined>,
  name: string,
  options: { defaultValue: number; min?: number; max: number },
): number {
  const raw = values[name];
  if (raw === undefined) return options.defaultValue;
  const parsed = Number(raw);
  const min = options.min ?? 1;
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(parsed) || parsed < min || parsed > options.max) {
    throw new Error(`${name} must be an integer from ${min} to ${options.max}`);
  }
  return parsed;
}
