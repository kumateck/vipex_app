import { createHash } from 'node:crypto';
import { describe, expect, it } from 'bun:test';
import { isImplementedReportUrl } from './report-availability';
import { ROUTES } from './routes';
import type { SubItem } from './types';

function collectUrls(): string[] {
  const urls: string[] = [];
  const walk = (node: { url?: string; items?: SubItem[]; children?: SubItem[] }) => {
    if (node.url) urls.push(node.url);
    for (const child of [...(node.items ?? []), ...(node.children ?? [])]) walk(child);
  };
  for (const group of ROUTES) for (const item of group.menu) walk(item);
  return urls;
}

// Guards the split of the former 1,998-line navigation.tsx into per-domain files.
// If you change navigation on purpose, update the expected values in the same change.
describe('navigation routes', () => {
  it('keeps the group order', () => {
    expect(ROUTES.map((group) => group.title)).toEqual([
      'Workspace',
      'Operations',
      'Fleet Transport',
      'Commercial',
      'Finance',
      'Human Capital',
      'Supply Chain',
      'Governance',
      'Insights',
      'Technology',
    ]);
  });

  it('keeps every page URL, once, in the same order', () => {
    const urls = collectUrls();
    expect(urls).toHaveLength(309);
    expect(new Set(urls).size).toBe(urls.length);
    expect(createHash('sha256').update(urls.join('\n')).digest('hex').slice(0, 16)).toBe(
      '110f2f4e786b8ec3',
    );
  });

  it('hides report pages that do not exist yet', () => {
    const reportUrls = collectUrls().filter((url) => url.startsWith('/reports/'));
    expect(reportUrls.length).toBeGreaterThan(0);
    expect(reportUrls.every((url) => isImplementedReportUrl(url))).toBe(true);
  });
});
