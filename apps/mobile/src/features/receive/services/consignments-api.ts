import { apiRequest } from '@mobile/lib/api';

export type IncomingConsignment = {
  id: string;
  code: string;
  sourceId: string;
  sourceName: string;
  destinationId: string;
  consignmentDate: string;
  serialForDay: number;
  status: number;
  closedBy: string | null;
  closedAt: string | null;
  closedWithExceptions: boolean;
  closeExceptionReason: string | null;
  arrived: number;
  total: number;
};

export type ConsignmentDetail = Omit<IncomingConsignment, 'sourceName'> & { companyId: string };

export type ConsignmentItem = {
  parcelId: string;
  trackingCode: string;
  bookingCode: string;
  parcelDetails: string;
  senderName: string;
  receiverName: string;
  addedAt: string;
  arrivedAt: string | null;
  arrivedBy: string | null;
  arrivedByName: string | null;
};

export type ReceiveConsignmentItemResult =
  | {
      outcome: 'RECEIVED';
      parcelId: string;
      trackingCode: string;
      bookingCode: string;
      arrived: number;
      total: number;
    }
  | {
      outcome: 'ALREADY_RECEIVED';
      parcelId: string;
      trackingCode: string;
      bookingCode: string;
      arrivedAt: string;
      arrivedByName: string | null;
    }
  | {
      outcome: 'WRONG_CONSIGNMENT';
      parcelId: string;
      trackingCode: string;
      bookingCode: string;
      belongsToConsignmentId: string | null;
      belongsToConsignmentCode: string | null;
    }
  | {
      outcome: 'NOT_DISPATCHED';
      parcelId: string;
      trackingCode: string;
      bookingCode: string;
      sourceBranchId: string;
      sourceBranchName: string | null;
    };

export type CloseConsignmentResult = {
  status: number;
  arrived: number;
  total: number;
  missingParcelIds: string[];
};

export async function listIncomingConsignments(
  accessToken: string,
  input: { companyId: string; destinationId: string },
): Promise<IncomingConsignment[]> {
  return apiRequest<IncomingConsignment[]>({
    path: '/shipments/consignments/incoming',
    token: accessToken,
    query: { companyId: input.companyId, destinationId: input.destinationId },
  });
}

export async function getConsignmentDetail(
  accessToken: string,
  consignmentId: string,
): Promise<ConsignmentDetail> {
  return apiRequest<ConsignmentDetail>({
    path: `/shipments/consignments/${consignmentId}`,
    token: accessToken,
  });
}

export async function listConsignmentItems(
  accessToken: string,
  consignmentId: string,
): Promise<ConsignmentItem[]> {
  return apiRequest<ConsignmentItem[]>({
    path: `/shipments/consignments/${consignmentId}/items`,
    token: accessToken,
  });
}

export async function receiveConsignmentItem(
  accessToken: string,
  consignmentId: string,
  code: string,
): Promise<ReceiveConsignmentItemResult> {
  return apiRequest<ReceiveConsignmentItemResult>({
    path: `/shipments/consignments/${consignmentId}/receive`,
    method: 'POST',
    token: accessToken,
    body: { code },
  });
}

export async function closeConsignment(
  accessToken: string,
  consignmentId: string,
  input?: { forceWithExceptions?: boolean; exceptionReason?: string },
): Promise<CloseConsignmentResult> {
  return apiRequest<CloseConsignmentResult>({
    path: `/shipments/consignments/${consignmentId}/close`,
    method: 'POST',
    token: accessToken,
    body: {
      forceWithExceptions: input?.forceWithExceptions,
      exceptionReason: input?.exceptionReason,
    },
  });
}
