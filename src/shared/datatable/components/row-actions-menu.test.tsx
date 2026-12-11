import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { rowActionLabels } from '../lib/row-action-labels';
import { RowActionsCell, RowActionsMenu } from './row-actions-menu';

const noop = () => {};
const ReadyMadeItem = (_props: { label: string }) => null;

describe('row actions menu', () => {
  test('shows the main action as a button and the rest behind a labelled ⋮ trigger', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <RowActionsCell
          label="Return actions"
          primary={<button type="button">Receive at Source</button>}
          actions={[{ label: 'Review Details', onSelect: noop }]}
        />
      </MemoryRouter>,
    );
    expect(html).toContain('Receive at Source');
    expect(html).toContain('aria-label="Return actions"');
    expect(html).toContain('data-row-click="ignore"');
    // Menu items render only when opened.
    expect(html).not.toContain('Review Details');
  });

  test('renders no trigger when every action is hidden', () => {
    const html = renderToStaticMarkup(
      <RowActionsMenu actions={[{ label: 'Reject', hidden: true, onSelect: noop }]} />,
    );
    expect(html).toBe('');
  });

  test('lists visible menu labels, ready-made items first, without opening the menu', () => {
    const cell = (
      <RowActionsCell
        actions={[
          { label: 'Manage Reconciliation', href: '/parcels/reconciliation-cases' },
          { label: 'Open in Receiver Cashier', hidden: true, onSelect: noop },
          { label: 'Reject', destructive: true, onSelect: noop },
        ]}
      >
        <ReadyMadeItem label="View Details" />
      </RowActionsCell>
    );
    expect(rowActionLabels(cell)).toEqual(['View Details', 'Manage Reconciliation', 'Reject']);
  });
});
