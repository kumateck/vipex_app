import { mobileApiGet, mobileApiPatch, mobileApiPost, mobileApiPut } from '@mobile/lib/api';

export const listShelfPickers = (token: string) =>
  mobileApiGet<Array<{ id: string; fullname: string }>>({
    path: '/shipments/parcels/shelf-picker-staff',
    token,
  });

export const updateShelfPicker = (
  token: string,
  id: string,
  userId: string,
  expectedPickerStaffId?: string | null,
) =>
  mobileApiPost({
    path: `/shipments/parcels/${id}/update-shelf-picker`,
    token,
    body: { userId, expectedPickerStaffId },
  });

export const lookupSecondReceiver = (token: string, id: string, telephone: string) =>
  mobileApiGet<{ fullname: string | null }>({
    path: `/shipments/parcels/${id}/second-receiver/lookup`,
    token,
    query: { telephone },
  });

export const saveSecondReceiver = (
  token: string,
  id: string,
  telephone: string,
  fullname: string,
) =>
  mobileApiPut({
    path: `/shipments/parcels/${id}/second-receiver`,
    token,
    body: { telephone, fullname },
  });

export const updateQueueHold = (token: string, id: string, comment: string | null) =>
  mobileApiPatch({ path: `/pickup-queues/${id}/hold`, token, body: { comment } });
