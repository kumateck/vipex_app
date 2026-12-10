import { describe, expect, it } from 'bun:test';
import { stageTiles } from './stage-tiles';

const participant = (userId: string, displayName?: string, isMuted = false) => ({
  userId,
  displayName,
  joinedAt: '2026-12-07T10:00:00.000Z',
  isMuted,
  isVideoOff: true,
});

describe('stageTiles', () => {
  it('lists the others first and you last', () => {
    const tiles = stageTiles({
      currentUserId: 'ama',
      remoteIds: ['kofi'],
      participants: [participant('kofi', 'Kofi Mensah', true), participant('ama', 'Ama')],
      fallbackName: 'Kofi',
      isMuted: false,
    });
    expect(tiles.map((tile) => [tile.userId, tile.name, tile.muted, tile.isLocal])).toEqual([
      ['kofi', 'Kofi Mensah', true, false],
      ['ama', 'You', false, true],
    ]);
  });

  it('names the one other person after the chat when no name is known', () => {
    const tiles = stageTiles({
      currentUserId: 'ama',
      remoteIds: ['kofi'],
      participants: [],
      fallbackName: 'Kofi Mensah',
      isMuted: true,
    });
    expect(tiles[0]?.name).toBe('Kofi Mensah');
    expect(tiles[1]?.muted).toBe(true);
  });

  it('shows only you before anyone joins', () => {
    const tiles = stageTiles({
      currentUserId: 'ama',
      remoteIds: [],
      participants: [participant('ama')],
      fallbackName: 'Kofi',
      isMuted: false,
    });
    expect(tiles).toHaveLength(1);
  });
});
