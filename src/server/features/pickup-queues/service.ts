import { PaymentMethod } from '@/db/schemas/enums';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import { db } from '@/db/config';
import type { pickupQueues } from '@/db/schemas';
import { Conflict, Forbidden, NotFound } from '@/server/utils/http-error';
import { getBranchSvc } from '../branches/service';
import { listLocationOptionsRepo } from '../locations/repository';
import { getLocationSvc } from '../locations/service';
import { getParcelSvc } from '../shipments/parcels.service';
import { sendPickupQueueNotificationSvc } from '../notification-hub/service';
import { formatPickupQueueCode, getPickupQueueDate } from './queue-date';
import { isPickupQueueEnabledAtLocation } from './location-settings';
import {
  createPickupQueueRepo,
  getNextPickupQueueNumberRepo,
  getPickupQueueByParcelAndDateRepo,
  endOpenPickupQueuesRepo,
  lockPickupQueueNumberRepo,
  lockPickupQueueParcelRepo,
  listActivePickupQueuesForBranchRepo,
} from './repository';

type DbExecutor = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db;

function mapPickupQueue(queue: typeof pickupQueues.$inferSelect) {
  return {
    ...queue,
    queueDate: queue.queueDate.toISOString(),
    queuedAt: queue.queuedAt.toISOString(),
    endedAt: queue.endedAt ? queue.endedAt.toISOString() : null,
    createdAt: queue.createdAt.toISOString(),
    updatedAt: queue.updatedAt.toISOString(),
  };
}

export async function createPickupQueueSvc(input: {
  parcelId: string;
  queuedBy: string;
  scope?: { companyId: string | null; branchId: string | null };
  pickerStaffId?: string | null;
  idCardTypeId?: string | null;
  idCardNumber?: string | null;
  sendSms?: boolean;
}) {
  const parcel = await getParcelSvc(input.parcelId);
  if (
    input.scope &&
    (parcel.companyId !== input.scope.companyId || parcel.destinationId !== input.scope.branchId)
  ) {
    throw Forbidden('Issue pickup queue tickets at the destination branch');
  }
  if (!isOfficePickupStatus(parcel.status) || parcel.confirmedAt) {
    throw Conflict('Queue tickets can only be created for parcels awaiting pickup');
  }
  if (parcel.hasPendingReceiverHandover) {
    throw Conflict('Payment is already processed. Open the parcel in Awaiting Signature.');
  }

  const branch = await getBranchSvc(parcel.destinationId);
  const paymentBucket =
    parcel.method !== PaymentMethod.CREDIT && Number(parcel.plannedToBePaidPsw ?? 0) > 0
      ? 'TP'
      : 'SP';
  const queueLocationId = parcel.pickupLocationId ?? null;
  const queueLocation = queueLocationId ? await getLocationSvc(queueLocationId) : null;
  if (
    queueLocation &&
    (queueLocation.companyId !== parcel.companyId ||
      queueLocation.branchId !== parcel.destinationId ||
      queueLocation.isDeleted)
  )
    throw Conflict(
      'The assigned queue location is no longer active in this company and destination branch',
    );
  if (!queueLocation) throw Conflict('Assign a pickup location before issuing a queue ticket');
  const queueLocationName = queueLocation.name;

  const { ticket, created } = await db.transaction(async (tx) => {
    const current = await lockPickupQueueParcelRepo(parcel.id, tx);
    if (
      !current ||
      !isOfficePickupStatus(current.status) ||
      current.confirmedAt ||
      current.hasPendingReceiverHandover
    ) {
      throw Conflict('The parcel is no longer eligible for a pickup queue ticket');
    }
    if (
      current.destinationId !== parcel.destinationId ||
      current.pickupLocationId !== queueLocationId
    ) {
      throw Conflict('The pickup location changed. Refresh the parcel and try again.');
    }
    if (!(await isPickupQueueEnabledAtLocation(parcel, tx)))
      throw Conflict('This receiving location is not using pickup queues');
    const queueDate = getPickupQueueDate();
    const lookup = { parcelId: parcel.id, queueDate };
    const existing = await getPickupQueueByParcelAndDateRepo(lookup, tx);
    if (existing?.locationId === queueLocationId) return { ticket: existing, created: false };

    await endOpenPickupQueuesRepo({ parcelId: parcel.id }, tx);
    await lockPickupQueueNumberRepo(parcel.destinationId, null, queueDate, tx);
    const queueNumber = await getNextPickupQueueNumberRepo(
      {
        branchId: parcel.destinationId,
        queueDate,
      },
      tx,
    );

    const queueCode = formatPickupQueueCode(paymentBucket, queueDate, queueNumber);

    const ticket = await createPickupQueueRepo(
      {
        companyId: parcel.companyId,
        branchId: parcel.destinationId,
        locationId: queueLocationId,
        parcelId: parcel.id,
        paymentBucket,
        queueDate,
        queueNumber,
        queueCode,
        pickerStaffId: input.pickerStaffId ?? null,
        idCardTypeId: input.idCardTypeId ?? null,
        idCardNumber: input.idCardNumber?.trim() || null,
        queuedBy: input.queuedBy,
      },
      tx,
    );
    if (!ticket) throw Conflict('Unable to create pickup queue ticket right now. Please retry.');
    return { ticket, created: true };
  });

  const smsSent =
    created && input.sendSms !== false
      ? (
          await sendPickupQueueNotificationSvc({
            companyId: parcel.companyId,
            parcelId: parcel.id,
            queueCode: ticket.queueCode,
            queueNumber: ticket.queueNumber,
            branchName: branch.name,
            locationName: queueLocationName,
            locationPhone: queueLocation?.telephone ?? null,
          })
        ).sent
      : false;
  const smsStatus = !created
    ? 'existing'
    : input.sendSms === false
      ? 'not-requested'
      : smsSent
        ? 'sent'
        : 'failed';
  return {
    ...mapPickupQueue(ticket),
    smsSent,
    smsStatus,
    pickupLocationName: queueLocationName,
    pickupLocationPhone: queueLocation.telephone,
  };
}

export async function endPickupQueueForParcelSvc(
  input: { parcelId: string; endedBy?: string | null },
  executor?: DbExecutor,
) {
  await endOpenPickupQueuesRepo(input, executor);
}

async function assertPickupQueueBranchScope(branchId: string, companyId: string | null) {
  if (!companyId || (await getBranchSvc(branchId)).companyId !== companyId) {
    throw NotFound('Branch not found');
  }
}

export async function listActivePickupQueuesForBranchSvc(
  branchId: string,
  companyId?: string | null,
) {
  if (companyId !== undefined) await assertPickupQueueBranchScope(branchId, companyId);
  const rows = await listActivePickupQueuesForBranchRepo({
    branchId,
    queueDate: getPickupQueueDate(),
  });
  return rows.map(mapPickupQueue);
}

export async function listActivePickupQueueCardsForBranchSvc(input: {
  branchId: string;
  companyId?: string | null;
  paymentBucket?: 'SP' | 'TP' | null;
  locationId?: string;
  todayOnly?: boolean;
}) {
  if (input.companyId !== undefined) {
    await assertPickupQueueBranchScope(input.branchId, input.companyId);
  }
  const rows = await listActivePickupQueuesForBranchRepo({
    branchId: input.branchId,
    paymentBucket: input.paymentBucket ?? null,
    locationId: input.locationId,
    queueDate: input.todayOnly !== false ? getPickupQueueDate() : undefined,
  });

  return rows.map((row) => ({
    ...mapPickupQueue(row),
    parcelStatus: row.parcelStatus,
    callSender: row.callSender,
    homeDeliveryRequested: row.homeDeliveryRequested,
    hasHandoverNote: row.hasHandoverNote,
    handoverNoteCritical: row.handoverNoteCritical,
    trackingCode: row.trackingCode,
    bookingCode: row.bookingCode,
    pickupLocationName: row.pickupLocationName,
    pickupLocationPhone: row.pickupLocationPhone,
    receivingOfficeName: row.receivingOfficeName,
    parcelDetails: row.parcelDetails,
    plannedToBePaidPsw: row.plannedToBePaidPsw,
    chargePsw: row.chargePsw,
    receiverName: row.receiverName,
    receiverPhone: row.receiverPhone,
  }));
}

export async function listPickupQueueLocations(branchId: string, companyId: string | null) {
  await assertPickupQueueBranchScope(branchId, companyId);
  const options = await listLocationOptionsRepo({ companyId, branchId, canReceive: true });
  return options
    .filter((location) => location.usePickupQueue)
    .map(({ id, name }) => ({ id, name }));
}

export async function getPickupQueueByParcelSvc(parcelId: string, companyId: string | null) {
  const queue = await getPickupQueueByParcelAndDateRepo({
    parcelId,
    queueDate: getPickupQueueDate(),
  });
  if (!queue || queue.companyId !== companyId) throw NotFound('Pickup queue not found');
  return mapPickupQueue(queue);
}
