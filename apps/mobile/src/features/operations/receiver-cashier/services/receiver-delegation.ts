import { mobileApiDelete, mobileApiGet, mobileApiPost } from '@mobile/lib/api';
import type {
  ReceiverDelegationMode,
  ReceiverDelegationOverview,
} from '@/shared/shipments/receiver-cashier-delegation';

const path = '/cashiers/receiver-delegation';

export const getReceiverDelegations = (token: string) =>
  mobileApiGet<ReceiverDelegationOverview>({ path, token });

export const assignReceiverDelegate = (
  token: string,
  delegateId: string,
  mode: ReceiverDelegationMode,
) => mobileApiPost({ path, token, body: { delegateId, mode } });

export const revokeReceiverDelegate = (token: string, id: string) =>
  mobileApiDelete({ path: `${path}/${id}`, token });
