import { expect, test } from 'bun:test';
import { Provider } from 'react-redux';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { ParcelStatus } from '@/db/schemas/enums';
import type { ParcelSearchRow } from '@/features/operations/parcel/api/parcel.api';
import { useParcelCallOutcome } from '@/features/operations/parcel/hooks/use-parcel-call-outcome';
import { store } from '@/store';

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

const rows = [
  { id: 'dispatched', status: ParcelStatus.DISPATCHED },
  { id: 'pickup-a', status: ParcelStatus.AWAITING_PICKUP },
  { id: 'pickup-b', status: ParcelStatus.AWAITING_PICKUP },
] as ParcelSearchRow[];

test.each([
  { status: ParcelStatus.AWAITING_PICKUP, ids: ['pickup-a', 'pickup-b'], canSetDisposition: true },
  { status: ParcelStatus.DISPATCHED, ids: ['dispatched'], canSetDisposition: false },
])('keeps only the chosen status in the open bulk dialog and table selection', async (choice) => {
  let calls: ReturnType<typeof useParcelCallOutcome>;
  let tableSelection: ReadonlySet<string> | undefined;
  let renderer: ReactTestRenderer;

  function CallOutcome() {
    calls = useParcelCallOutcome(
      async () => {},
      (ids) => {
        tableSelection = ids;
      },
    );
    return null;
  }

  await act(async () => {
    renderer = create(
      <Provider store={store}>
        <CallOutcome />
      </Provider>,
    );
  });

  try {
    await act(async () => calls!.openBulk(rows));
    expect(calls!.dialogProps.mixedRouting).toBe(true);
    await act(async () => calls!.dialogProps.onKeepBulkStatus(ParcelStatus.ADDRESS_COLLECTED));
    expect(calls!.dialogProps.bulkRows).toEqual(rows);
    expect(tableSelection).toBeUndefined();

    await act(async () => calls!.dialogProps.onKeepBulkStatus(choice.status));
    const { bulkRows, selectedParcel, mixedRouting, canSetDisposition, saveBlocker } =
      calls!.dialogProps;
    expect(bulkRows.map((row) => row.id)).toEqual([...choice.ids]);
    expect(selectedParcel?.id).toBe(choice.ids[0]!);
    expect(tableSelection).toEqual(new Set(choice.ids));
    expect(mixedRouting).toBe(false);
    expect(canSetDisposition).toBe(choice.canSetDisposition);
    expect(saveBlocker).toBe('Select a call result.');
  } finally {
    await act(async () => renderer!.unmount());
  }
});
