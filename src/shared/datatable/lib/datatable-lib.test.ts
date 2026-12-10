import { describe, expect, it } from 'bun:test';
import {
  columnVisibilityKey,
  readColumnVisibility,
  writeColumnVisibility,
} from './column-visibility-storage';
import {
  clampPage,
  pageMetaFromServer,
  pageSizeOptions,
  pageSlice,
  pageWindow,
  rowRange,
} from './pagination';
import { opensRow, type RowClickEvent } from './row-activation';
import { pageSelectionState, togglePageSelected, toggleRowSelected } from './selection';
import { toPaginationRequest } from './server-request';

describe('pagination', () => {
  it('clamps a page when the total shrinks', () => {
    expect(clampPage(5, 21, 10)).toBe(3);
    expect(clampPage(0, 0, 10)).toBe(1);
  });

  it('reports the rows actually on the page', () => {
    expect(rowRange(3, 10, 21, 1)).toEqual({ from: 21, to: 21 });
    expect(rowRange(1, 10, 0, 0)).toEqual({ from: 0, to: 0 });
  });

  it('slices one page out of all rows', () => {
    expect(pageSlice([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
  });

  it('shows first, last and neighbours with gaps', () => {
    expect(pageWindow(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10]);
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
  });

  it('always offers the page size in use', () => {
    expect(pageSizeOptions(25)).toEqual([10, 20, 25, 30, 50, 100]);
  });

  it('reads the VIPEX meta envelope and falls back when fields are missing', () => {
    expect(
      pageMetaFromServer(
        { page: 2, pageSize: 20, totalRecords: 45 },
        { page: 1, pageSize: 10 },
        20,
      ),
    ).toEqual({
      page: 2,
      pageSize: 20,
      totalRows: 45,
    });
    expect(pageMetaFromServer(undefined, { page: 3, pageSize: 10 }, 4)).toEqual({
      page: 3,
      pageSize: 10,
      totalRows: 24,
    });
  });
});

describe('selection', () => {
  it('keeps rows on other pages when the page is toggled', () => {
    const selected = new Set(['a', 'x']);
    expect([...togglePageSelected(selected, ['a', 'b'])].sort()).toEqual(['a', 'b', 'x']);
    expect([...togglePageSelected(new Set(['a', 'b', 'x']), ['a', 'b'])]).toEqual(['x']);
  });

  it('toggles one row and reports the page state', () => {
    expect([...toggleRowSelected(new Set(['a']), 'a')]).toEqual([]);
    expect(pageSelectionState(new Set(['a']), ['a', 'b'])).toBe('some');
    expect(pageSelectionState(new Set(['a', 'b']), ['a', 'b'])).toBe('all');
  });
});

describe('server request', () => {
  it('maps paging, sorting, trimmed search and filters to PaginationRequestDto', () => {
    expect(
      toPaginationRequest({
        page: 2,
        pageSize: 20,
        sorting: [{ id: 'createdAt', desc: true }],
        search: '  BK12 ',
        filters: { status: 3 },
      }),
    ).toEqual({
      page: 2,
      pageSize: 20,
      search: 'BK12',
      sort: [{ field: 'createdAt', direction: 'desc' }],
      filters: { status: 3 },
    });
    expect(
      toPaginationRequest({ page: 1, pageSize: 10, sorting: [], search: '  ' }).search,
    ).toBeUndefined();
  });
});

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  };
}

describe('column visibility storage', () => {
  it('round-trips and clears when everything is shown again', () => {
    const storage = memoryStorage();
    writeColumnVisibility('pickup', { phone: false }, storage);
    expect(readColumnVisibility('pickup', storage)).toEqual({ phone: false });
    writeColumnVisibility('pickup', {}, storage);
    expect(storage.getItem(columnVisibilityKey('pickup'))).toBeNull();
  });

  it('falls back to defaults for corrupt or unavailable storage', () => {
    const corrupt = memoryStorage({ [columnVisibilityKey('t')]: '{not json' });
    expect(readColumnVisibility('t', corrupt)).toEqual({});
    const wrongShape = memoryStorage({ [columnVisibilityKey('t')]: '{"a":"no","b":false}' });
    expect(readColumnVisibility('t', wrongShape)).toEqual({ b: false });
    expect(readColumnVisibility('t', undefined)).toEqual({});
  });
});

describe('row activation', () => {
  class FakeElement {
    constructor(
      private readonly matches: boolean,
      private readonly children: FakeElement[] = [],
    ) {}
    contains(node: unknown): boolean {
      return node === this || this.children.some((child) => child.contains(node));
    }
    closest(): FakeElement | null {
      return this.matches ? this : null;
    }
  }
  const base = {
    defaultPrevented: false,
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
  };

  it('opens on a plain click on a cell and ignores controls, modifiers and other buttons', () => {
    const original = (globalThis as { Element?: unknown }).Element;
    (globalThis as { Element?: unknown }).Element = FakeElement;
    try {
      const text = new FakeElement(false);
      const button = new FakeElement(true);
      const row = new FakeElement(false, [text, button]);
      const click = (target: FakeElement, extra: Partial<RowClickEvent> = {}) =>
        opensRow({ ...base, target: target as never, currentTarget: row as never, ...extra });
      expect(click(text)).toBe(true);
      expect(click(button)).toBe(false);
      expect(click(text, { ctrlKey: true })).toBe(false);
      expect(click(text, { button: 2 })).toBe(false);
      expect(click(new FakeElement(false))).toBe(false); // from a portal outside the row
    } finally {
      (globalThis as { Element?: unknown }).Element = original;
    }
  });
});
