import { mobileApiPost } from '@mobile/lib/api';
import {
  listConsignmentItems,
  type ConsignmentItem,
  type ReceiveConsignmentItemResult,
} from '@mobile/features/receive/services/consignments-api';

export type ReceivingConsignmentItem = ConsignmentItem & {
  callSender?: boolean;
  pickupLocationName?: string | null;
  receivingOfficeName?: string | null;
};

export function listReceivingConsignmentItems(
  token: string,
  consignmentId: string,
): Promise<ReceivingConsignmentItem[]> {
  return listConsignmentItems(token, consignmentId);
}

export function receiveConsignmentParcel(
  token: string,
  consignmentId: string,
  code: string,
  receivingOfficeId?: string,
) {
  return mobileApiPost<ReceiveConsignmentItemResult>({
    path: `/shipments/consignments/${consignmentId}/receive`,
    token,
    body: { code, receivingOfficeId },
  });
}
