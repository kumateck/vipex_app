import { describe, expect, it } from 'bun:test';
import type { Route } from '@/shared/navigation';
import {
  buildNavGroups,
  getNavGroupFlags,
  groupHoldsPath,
  resolveActiveGroupId,
} from './build-nav-groups';

const ROUTES: Route[] = [
  {
    title: 'Workspace',
    menu: [
      { title: 'Dashboard', url: '/dashboard', icon: 'LayoutDashboard' },
      {
        title: 'Internal Communication',
        icon: 'MessageSquare',
        items: [{ title: 'Team Chat', url: '/communication/chat' }],
      },
      { title: 'Help Center', url: '/help', icon: 'CircleQuestionMark' },
    ],
  },
  {
    title: 'Operations',
    menu: [
      {
        title: 'Booking & Shipping',
        icon: 'Package',
        items: [{ title: 'New Booking', url: '/parcels/book' }],
      },
    ],
  },
];

describe('buildNavGroups', () => {
  it('moves chat and help out of Workspace into their own rail entries', () => {
    const groups = buildNavGroups(ROUTES, getNavGroupFlags(ROUTES));
    expect(groups.map((group) => group.id)).toEqual([
      'Workspace',
      'Internal Communication',
      'Help Center',
      'Operations',
    ]);
    expect(groups[0]!.menu.map((item) => item.title)).toEqual(['Dashboard']);
    expect(groups[1]!.isCommunication).toBe(true);
    expect(groups[2]!.isHelp).toBe(true);
    expect(groups[3]!.iconName).toBe('Package');
  });

  it('omits chat and help when the user cannot see them', () => {
    const routes: Route[] = [{ title: 'Workspace', menu: [ROUTES[0]!.menu[0]!] }];
    const groups = buildNavGroups(routes, getNavGroupFlags(routes));
    expect(groups.map((group) => group.id)).toEqual(['Workspace']);
  });
});

describe('resolveActiveGroupId', () => {
  const flags = getNavGroupFlags(ROUTES);
  const groups = buildNavGroups(ROUTES, flags);

  it('keeps the selected group while it exists', () => {
    expect(resolveActiveGroupId(groups, 'Operations', '/dashboard', flags)).toBe('Operations');
  });

  it('picks the group that holds the current page', () => {
    expect(resolveActiveGroupId(groups, '', '/parcels/book', flags)).toBe('Operations');
    expect(resolveActiveGroupId(groups, '', '/communication/chat', flags)).toBe(
      'Internal Communication',
    );
    expect(resolveActiveGroupId(groups, '', '/help/getting-started', flags)).toBe('Help Center');
  });

  it('falls back to the first group, or none', () => {
    expect(resolveActiveGroupId(groups, 'Gone', '/unknown', flags)).toBe('Workspace');
    expect(resolveActiveGroupId([], 'Workspace', '/dashboard', flags)).toBe('');
  });
});

describe('groupHoldsPath', () => {
  const flags = getNavGroupFlags(ROUTES);
  const groups = buildNavGroups(ROUTES, flags);
  const byId = (id: string) => groups.find((group) => group.id === id);

  it('matches menu pages, and chat and help by prefix', () => {
    expect(groupHoldsPath(byId('Operations'), '/parcels/book')).toBe(true);
    expect(groupHoldsPath(byId('Internal Communication'), '/communication/chat/abc')).toBe(true);
    expect(groupHoldsPath(byId('Help Center'), '/help/getting-started')).toBe(true);
  });

  it('lets a chat page leave Workspace once the Chats group exists', () => {
    expect(groupHoldsPath(byId('Workspace'), '/communication/chat/abc')).toBe(false);
    expect(groupHoldsPath(undefined, '/dashboard')).toBe(false);
  });
});
