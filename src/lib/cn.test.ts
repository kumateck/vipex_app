import { describe, expect, it } from 'bun:test';
import { cn } from './utils';

describe('cn', () => {
  it('treats text-ui as a font size, not a colour', () => {
    expect(cn('text-ui', 'text-muted-foreground')).toBe('text-ui text-muted-foreground');
    expect(cn('text-ui', 'text-sm')).toBe('text-sm');
  });

  it('still merges colours', () => {
    expect(cn('text-red-500', 'text-muted-foreground')).toBe('text-muted-foreground');
  });

  it('merges density spacing tokens with Tailwind sizes', () => {
    expect(cn('h-field w-full', 'h-9')).toBe('w-full h-9');
    expect(cn('h-9', 'h-field')).toBe('h-field');
    expect(cn('p-card', 'p-4')).toBe('p-4');
  });
});
