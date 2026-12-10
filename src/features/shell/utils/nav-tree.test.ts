import { describe, expect, it } from 'bun:test';
import { containsPath, firstNavigableUrl, type NavTreeNode } from './nav-tree';

const NODE: NavTreeNode = {
  title: 'Reports',
  items: [
    { title: 'Empty', children: [] },
    { title: 'Financial', children: [{ title: 'Trial Balance', url: '/reports/tb' }] },
  ],
};

describe('nav tree helpers', () => {
  it('finds the first page in a section', () => {
    expect(firstNavigableUrl(NODE)).toBe('/reports/tb');
    expect(firstNavigableUrl({ title: 'None' })).toBeNull();
  });

  it('matches the current page exactly', () => {
    expect(containsPath(NODE, '/reports/tb')).toBe(true);
    expect(containsPath(NODE, '/reports/tb/print')).toBe(false);
  });
});
