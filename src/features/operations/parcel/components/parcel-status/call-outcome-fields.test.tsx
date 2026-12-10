import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ParcelStatus } from '@/db/schemas/enums';
import { getCallOutcomeSaveBlocker } from '../../utils/call-outcome-save-blocker';
import { BulkCallSelectionSummary } from './bulk-call-selection-summary';
import { CallNextActionFields } from './call-next-action-fields';

test('explains an incompatible bulk selection and counts its parcel statuses', () => {
  const html = renderToStaticMarkup(
    <BulkCallSelectionSummary
      mixedRouting
      onKeepStatus={() => {}}
      rows={[
        { bookingCode: 'A', status: ParcelStatus.AWAITING_PICKUP },
        { bookingCode: 'B', status: ParcelStatus.DISPATCHED },
        { bookingCode: 'C', status: ParcelStatus.AWAITING_PICKUP },
      ]}
    />,
  );
  expect(html).toContain('Save is disabled');
  expect(html).toContain('Keep Awaiting Pickup (Office Pickup) · 2');
  expect(html).toContain('Keep Dispatched (Home Delivery) · 1');
});

test('shows the effect of closing an answered call already in delivery', () => {
  const html = renderToStaticMarkup(
    <CallNextActionFields
      picked
      canSetDisposition={false}
      outcome={null}
      arrivalAction={null}
      onOutcomeChange={() => {}}
      onArrivalActionChange={() => {}}
    />,
  );
  expect(html).toContain('Follow up later');
  expect(html).toContain('keep the current delivery status');
  expect(html).not.toContain('Customer requested home delivery');
});

test('keeps a complete bulk form blocked if its parcels have incompatible next actions', () => {
  const complete = {
    mixedRouting: false,
    isBulk: true,
    confirmedSimilar: true,
    callResult: 'picked',
    responseNote: 'Will collect at the office',
    outcome: 'pickup',
    arrivalAction: null,
    receiverReady: true,
  } as const;
  expect(getCallOutcomeSaveBlocker(complete)).toBeNull();
  expect(getCallOutcomeSaveBlocker({ ...complete, mixedRouting: true })).toContain(
    'status to keep',
  );
  expect(getCallOutcomeSaveBlocker({ ...complete, outcome: null })).toBe('Choose a next action.');
  expect(getCallOutcomeSaveBlocker({ ...complete, responseNote: '   ' })).toBe(
    'Enter what the customer said.',
  );
});
