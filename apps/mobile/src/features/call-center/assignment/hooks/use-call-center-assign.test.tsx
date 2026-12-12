import { afterAll, beforeEach, expect, mock, test } from 'bun:test';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { ParcelSearchRow } from '@mobile/types/parcels';

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

let permissions: string[] = [];
let failSave = false;
const assigned = mock(async (_token: string, _ids: string[], _userId: string) => {
  if (failSave) throw new Error('Assign eligible parcels with an open call');
  return { success: true, assignedCount: _ids.length };
});
const notifySuccess = mock((_message: string) => {});
const notifyError = mock((_title: string, _message: string) => {});

mock.module('@mobile/providers/auth-provider', () => ({
  useAuth: () => ({
    session: { user: { permissions } },
    withAuth: <T,>(run: (token: string) => Promise<T>) => run('token'),
  }),
}));
mock.module('@mobile/lib/notify', () => ({ notifySuccess, notifyError }));
mock.module('../services', () => ({
  assignCallCenterParcels: assigned,
  listAssignmentStaff: async () => [{ id: 'staff-a', fullname: 'Ama' }],
}));
const { useCallCenterAssign } = await import('./use-call-center-assign');
afterAll(() => mock.restore());

const row = (id: string, staffId: string | null = null) =>
  ({ id, bookingCode: id, callCenterAssignedToUserId: staffId }) as ParcelSearchRow;

let state: ReturnType<typeof useCallCenterAssign>;
const onSaved = mock(() => {});
function Probe({ parcels }: { parcels: ParcelSearchRow[] }) {
  state = useCallCenterAssign(parcels, onSaved);
  return null;
}
async function render(parcels: ParcelSearchRow[]) {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<Probe parcels={parcels} />);
  });
  return renderer;
}

beforeEach(() => {
  permissions = ['CanAssignCallCenterParcels'];
  failSave = false;
  for (const fn of [assigned, notifySuccess, notifyError, onSaved]) fn.mockClear();
});

test('only staff with the assign permission can assign', async () => {
  permissions = ['CanReadCallCenterAssignment'];
  await render([row('a')]);
  expect(state.canAssign).toBe(false);
});

test('opens one parcel on its current assignee and saves the new choice', async () => {
  await render([row('a', 'staff-b')]);
  await act(async () => state.openOne(row('a', 'staff-b')));
  expect(state.sheet.staffId).toBe('staff-b');
  await act(async () => state.sheet.setStaffId('staff-a'));
  await act(async () => state.sheet.onSave());
  expect(assigned).toHaveBeenCalledWith('token', ['a'], 'staff-a');
  expect(notifySuccess).toHaveBeenCalledWith('a assigned to Ama');
  expect(onSaved).toHaveBeenCalledTimes(1);
  expect(state.sheet.targets).toEqual([]);
});

test('assigns only selected parcels that are still on the page', async () => {
  const renderer = await render([row('a'), row('b'), row('c')]);
  await act(async () => state.toggleAll());
  expect(state.selectedCount).toBe(3);
  await act(async () => renderer.update(<Probe parcels={[row('b'), row('c')]} />));
  await act(async () => state.openSelected());
  await act(async () => state.sheet.setStaffId('staff-a'));
  await act(async () => state.sheet.onSave());
  expect(assigned).toHaveBeenCalledWith('token', ['b', 'c'], 'staff-a');
  expect(state.selectedCount).toBe(0);
});

test('keeps the sheet and selection when saving fails', async () => {
  failSave = true;
  await render([row('a'), row('b')]);
  await act(async () => state.toggle('a'));
  await act(async () => state.openSelected());
  await act(async () => state.sheet.setStaffId('staff-a'));
  await act(async () => state.sheet.onSave());
  expect(notifyError).toHaveBeenCalledTimes(1);
  expect(onSaved).not.toHaveBeenCalled();
  expect(state.sheet.targets).toHaveLength(1);
  expect(state.selectedCount).toBe(1);
});
