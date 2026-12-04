import { expect, test } from 'bun:test';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { ParcelStatus } from '@/db/schemas/enums';
import { useReceiverCashierView } from '@/features/operations/parcel/components/parcel-receiver-cashier';

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

test('opens Sender Returns with the booking from the link and allows switching tabs', async () => {
  let cashier: ReturnType<typeof useReceiverCashierView>;
  let renderer: ReactTestRenderer;
  let search: string;
  const statuses: number[] = [];
  const setStatus = (status: number) => statuses.push(status);

  function Cashier() {
    cashier = useReceiverCashierView(setStatus);
    search = useLocation().search;
    return null;
  }

  await act(async () => {
    renderer = create(
      <MemoryRouter initialEntries={['/parcels/receiver-cashier?senderReturn=TEST12345A']}>
        <Cashier />
      </MemoryRouter>,
    );
  });

  try {
    expect(cashier!.view).toBe('returns');
    expect(cashier!.senderReturnSearch).toBe('TEST12345A');

    await act(async () => cashier!.changeView('delivered'));
    expect(cashier!.view).toBe('delivered');
    expect(search!).toBe('');
    expect(statuses).toEqual([ParcelStatus.DELIVERED_BY_OFFICE]);

    await act(async () => cashier!.changeView('awaiting'));
    expect(cashier!.view).toBe('awaiting');
    expect(statuses.at(-1)).toBe(ParcelStatus.AWAITING_PICKUP);
  } finally {
    await act(async () => renderer!.unmount());
  }
});
