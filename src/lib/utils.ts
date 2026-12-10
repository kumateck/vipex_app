import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Design tokens from src/shared/theme/tokens.css that tailwind-merge does not know:
// - `text-ui` is a font size (otherwise treated as a colour and dropped next to `text-muted-foreground`);
// - the density spacing scale (`h-field`, `h-control`, `p-card`, ...), so `cn('h-field', 'h-9')` keeps only `h-9`.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: { 'font-size': [{ text: ['ui'] }] },
    theme: {
      spacing: [
        'field',
        'field-sm',
        'control',
        'control-sm',
        'control-xs',
        'control-lg',
        'table-head',
        'cell-x',
        'cell-y',
        'card',
        'layout',
        'page',
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sanitizeNumber(value: string | number | null | undefined): number {
  const num = Number(value);
  return isNaN(num) || value === null || value === undefined ? 0 : num;
}

export function sanitizeString(value: string | null | undefined | number): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  return String(value);
}
