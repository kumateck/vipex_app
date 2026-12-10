import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FilterBar } from './filter-bar';
import { FilterDialog } from './filter-dialog';

describe('FilterDialog', () => {
  test('shows a Filters button and keeps the controls out of the page', () => {
    const html = renderToStaticMarkup(
      <FilterDialog>
        <span>Source branch control</span>
      </FilterDialog>,
    );
    expect(html).toContain('Filters');
    expect(html).not.toContain('Source branch control');
  });

  test('shows the number of filters in use', () => {
    const html = renderToStaticMarkup(<FilterDialog activeCount={2}>x</FilterDialog>);
    expect(html).toContain('aria-label="Filters, 2 in use"');
    expect(html).toContain('>2<');
  });

  test('FilterBar puts its filters in the dialog when asked', () => {
    const html = renderToStaticMarkup(
      <FilterBar filtersInDialog activeFilters={1}>
        <span>Rider control</span>
      </FilterBar>,
    );
    expect(html).toContain('aria-label="Filters, 1 in use"');
    expect(html).not.toContain('Rider control');
  });
});
