import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { SelectionActions } from './selection-actions';
import { TwoLineCell } from './two-line-cell';

describe('TwoLineCell', () => {
  test('shows the main line with its screen-reader label and skips empty second lines', () => {
    const html = renderToStaticMarkup(
      <TwoLineCell primary="Main Ama" srLabel="Receiver" secondary={['0241111111', null, '']} />,
    );
    expect(html).toContain('<span class="sr-only">Receiver: </span>Main Ama');
    expect(html).toContain('0241111111');
    expect(html.match(/text-muted-foreground text-xs/g)).toHaveLength(1);
  });

  test('shows a dash for an empty main line', () => {
    expect(renderToStaticMarkup(<TwoLineCell primary="" />)).toContain('>-<');
  });
});

describe('SelectionActions', () => {
  test('renders nothing until a row is selected', () => {
    expect(
      renderToStaticMarkup(
        <SelectionActions count={0} onClear={() => {}}>
          <button type="button">Act</button>
        </SelectionActions>,
      ),
    ).toBe('');
  });

  test('shows the count, the actions and Clear once rows are selected', () => {
    const one = renderToStaticMarkup(
      <SelectionActions count={1} noun="parcel" onClear={() => {}}>
        <button type="button">Mark 1 arrived</button>
      </SelectionActions>,
    );
    expect(one).toContain('1 parcel selected');
    expect(one).toContain('Mark 1 arrived');
    expect(one).toContain('Clear');
    expect(
      renderToStaticMarkup(
        <SelectionActions count={3} noun="parcel" onClear={() => {}}>
          <button type="button">Act</button>
        </SelectionActions>,
      ),
    ).toContain('3 parcels selected');
  });
});
