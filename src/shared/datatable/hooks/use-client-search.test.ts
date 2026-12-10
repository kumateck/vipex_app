import { describe, expect, it } from 'bun:test';
import { matchRows } from './use-client-search';

type Row = { id: string; name: string; branch: string };
const ROWS: Row[] = [
  { id: '1', name: 'Bubble wrap', branch: 'Accra' },
  { id: '2', name: 'Packing tape', branch: 'Kumasi' },
  { id: '3', name: 'Bubble mailer', branch: 'Kumasi' },
];
const toText = (row: Row) => `${row.name} ${row.branch}`;
const ids = (rows: readonly Row[]) => rows.map((row) => row.id);

describe('matchRows', () => {
  it('keeps everything for an empty term', () => {
    expect(ids(matchRows(ROWS, '   ', toText))).toEqual(['1', '2', '3']);
  });

  it('matches case-insensitively and needs every word', () => {
    expect(ids(matchRows(ROWS, 'BUBBLE', toText))).toEqual(['1', '3']);
    expect(ids(matchRows(ROWS, 'bubble  kumasi', toText))).toEqual(['3']);
    expect(ids(matchRows(ROWS, 'stapler', toText))).toEqual([]);
  });
});
