import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { rowActionLabels, type VxCellContext, type VxColumnDef } from '@/shared/datatable';
import type { SenderReturnRow } from '@/shared/shipments/sender-return';
import { useSenderReturnColumns } from './use-sender-return-columns';

const row = { id: 'r1', bookingCode: 'AO2669549W' } as SenderReturnRow;
const noop = () => {};

function ActionCell({ view }: { view: 'incoming' | 'cashier-history' }) {
  const columns: VxColumnDef<SenderReturnRow>[] = useSenderReturnColumns({
    view,
    allowAction: true,
    rowActions: () => [
      { label: 'Review Details', onSelect: noop },
      { label: 'Manage Reconciliation', onSelect: noop },
    ],
    onAction: noop,
    onReprint: noop,
  });
  const cell = columns.find((column) => column.id === 'actions')?.cell;
  if (typeof cell !== 'function') throw new Error('No actions cell');
  const element = cell({ row: { original: row } } as unknown as VxCellContext<
    SenderReturnRow,
    unknown
  >);
  return (
    <>
      {element}
      <output>{rowActionLabels(element).join(' | ')}</output>
    </>
  );
}

test('Returns to Source keeps the main action as a button and moves the rest to the menu', () => {
  const html = renderToStaticMarkup(<ActionCell view="incoming" />);
  expect(html).toMatch(/<button[^>]*>Receive at Source<\/button>/);
  expect(html).toContain('aria-label="Return actions"');
  expect(html).toContain('<output>Review Details | Manage Reconciliation</output>');
});

test('completed cashier returns offer Reprint Receipt in the menu', () => {
  const html = renderToStaticMarkup(<ActionCell view="cashier-history" />);
  expect(html).toContain('Review Details | Manage Reconciliation | Reprint Receipt');
});
