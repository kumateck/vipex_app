import { describe, expect, test } from 'bun:test';
import { columnAlignClass } from './column-align';

describe('columnAlignClass', () => {
  test('right-aligns columns marked align right with tabular figures', () => {
    expect(columnAlignClass({ meta: { align: 'right' } } as never)).toBe('text-right tabular-nums');
  });

  test('leaves other columns alone', () => {
    expect(columnAlignClass({} as never)).toBeFalsy();
    expect(columnAlignClass({ meta: {} } as never)).toBeFalsy();
  });
});
