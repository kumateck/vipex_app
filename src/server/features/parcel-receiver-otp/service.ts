import { requireOtpSmsDelivery, type OtpDeliveryChannel } from './otp-sms-delivery';
import { RECEIVER_OTP_EXPIRY_MINUTES } from '@/shared/shipments/receiver-otp-session';
import { isOfficePickupStatus } from '@/shared/shipments/office-pickup';
import { BadRequest, Conflict, NotFound, Unauthorized } from '@/server/utils/http-error';
import { generateOpaqueToken, generateOtpCode, hashOtp } from '@/server/utils/otp';
import { getParcelSvc } from '../shipments/parcels.service';
import { getParcelRecipientsRepo } from '../notification-hub/repository';
import { dispatchSmsEventSvc, dispatchWhatsAppEventSvc } from '../notification-hub/service';
import { getWhatsAppAvailabilitySvc } from '../whatsapp-messaging/availability.service';
import {
  consumeOtpTokenRepo,
  createParcelReceiverOtpRepo,
  expireFailedParcelReceiverOtpRepo,
  getActiveParcelReceiverOtpRepo,
  getVerifiedOtpByTokenRepo,
  incrementOtpAttemptsRepo,
  markOtpVerifiedRepo,
  renewRiderOtpRepo,
  type PhoneSlot,
  type TargetReceiver,
} from './repository';

const VERIFICATION_TOKEN_TTL_MS = 10 * 60 * 1000;
const RIDER_HANDOVER_VERIFICATION_TTL_MS = 3 * 60 * 60 * 1000;

async function assertOfficePickupParcel(parcelId: string) {
  const parcel = await getParcelSvc(parcelId);
  if (!isOfficePickupStatus(parcel.status) || parcel.confirmedAt) {
    throw Conflict('Receiver OTP verification is only available for parcels awaiting pickup');
  }
  return parcel;
}

async function assertWhatsAppAvailable(companyId: string) {
  const availability = await getWhatsAppAvailabilitySvc(companyId);
  if (!availability.moduleEnabled) {
    throw BadRequest('WhatsApp Messaging is not enabled for this company');
  }
  if (!availability.configured) {
    throw BadRequest('WhatsApp is not configured. Complete WhatsApp Settings or send by SMS.');
  }
}

async function resolveTargetPhone(
  companyId: string,
  parcelId: string,
  targetReceiver: TargetReceiver,
  phoneSlot: PhoneSlot = 'primary',
) {
  const recipients = await getParcelRecipientsRepo(companyId, parcelId);
  if (!recipients) throw NotFound('Parcel not found');

  const target = targetReceiver === 'second' ? recipients.secondary : recipients.primary;
  // The secondary-phone choice only applies to the main receiver — the
  // second receiver's own record doesn't offer a phone-slot choice here.
  const phone =
    targetReceiver === 'main' && phoneSlot === 'secondary'
      ? recipients.primary?.phone2
      : target?.phone;

  if (!phone) {
    throw Conflict(
      targetReceiver === 'second'
        ? 'Second receiver has no phone on file'
        : phoneSlot === 'secondary'
          ? 'Receiver has no second phone on file'
          : 'Receiver has no phone on file',
    );
  }

  return {
    phone,
    name: target?.name ?? 'Customer',
    branch: recipients.branch,
    location: recipients.location,
    locationPhone: recipients.locationPhone,
  };
}

export async function requestReceiverOtpSvc(input: {
  companyId: string;
  branchId: string;
  parcelId: string;
  targetReceiver: TargetReceiver;
  requestedBy: string;
  force?: boolean;
  phoneSlot?: PhoneSlot;
  channel?: OtpDeliveryChannel;
  deliveryRiderId?: string;
}) {
  const channel = input.channel ?? 'sms';
  if (!input.deliveryRiderId) await assertOfficePickupParcel(input.parcelId);
  if (channel === 'whatsapp') await assertWhatsAppAvailable(input.companyId);
  const { phone, name, branch, location, locationPhone } = await resolveTargetPhone(
    input.companyId,
    input.parcelId,
    input.targetReceiver,
    input.phoneSlot,
  );

  const existing = input.deliveryRiderId
    ? null
    : await getActiveParcelReceiverOtpRepo(input.parcelId, input.targetReceiver);
  if (existing && !input.force) {
    throw Conflict(
      `An active OTP already exists and expires at ${existing.expiresAt.toISOString()}. Use force=true to resend.`,
    );
  }

  const otp = generateOtpCode();
  const otpHash = await hashOtp(input.parcelId, otp);
  const expiresAt = new Date(Date.now() + RECEIVER_OTP_EXPIRY_MINUTES * 60_000);

  const values = {
    companyId: input.companyId,
    branchId: input.branchId,
    parcelId: input.parcelId,
    targetReceiver: input.targetReceiver,
    phone,
    channel,
    otpHash,
    expiresAt,
    createdBy: input.requestedBy,
  };
  const created = input.deliveryRiderId
    ? await renewRiderOtpRepo({ ...values, deliveryRiderId: input.deliveryRiderId })
    : await createParcelReceiverOtpRepo(values);

  if (!created) throw Conflict('Unable to create OTP right now. Please retry.');

  const recipient = {
    companyId: input.companyId,
    phone,
    recipientType: input.targetReceiver === 'second' ? 'second_receiver' : 'receiver',
    recipientName: name,
    variables: {
      receiverName: name,
      otp,
      expiresInMinutes: RECEIVER_OTP_EXPIRY_MINUTES,
      branch,
      location,
      locationPhone,
    },
    metadataJson: {
      parcelId: input.parcelId,
      targetReceiver: input.targetReceiver,
      phoneSlot: input.phoneSlot ?? 'primary',
      channel,
    },
  };

  await requireOtpSmsDelivery({
    channel,
    expireFailedOtp: () => expireFailedParcelReceiverOtpRepo(created.id),
    send: () =>
      channel === 'whatsapp'
        ? dispatchWhatsAppEventSvc({ ...recipient, eventCode: 'receiver_pickup_otp' })
        : dispatchSmsEventSvc({ ...recipient, eventCode: 'receiver_pickup_otp' }),
  });

  return {
    expiresAt: expiresAt.toISOString(),
    channel,
    serverNow: new Date().toISOString(),
    ...(input.deliveryRiderId
      ? { resendAvailableAt: new Date(created.createdAt.getTime() + 60_000).toISOString() }
      : {}),
  };
}

export async function verifyReceiverOtpSvc(input: {
  companyId: string;
  parcelId: string;
  targetReceiver: TargetReceiver;
  otp: string;
  deliveryRiderId?: string;
}) {
  const [active, candidateHash] = await Promise.all([
    getActiveParcelReceiverOtpRepo(input.parcelId, input.targetReceiver, input.deliveryRiderId),
    hashOtp(input.parcelId, input.otp),
  ]);
  const resumeRiderVerification = async () => {
    if (!input.deliveryRiderId) return null;
    const saved = await getActiveParcelReceiverOtpRepo(
      input.parcelId,
      input.targetReceiver,
      input.deliveryRiderId,
      true,
    );
    if (
      saved?.companyId !== input.companyId ||
      saved.otpHash !== candidateHash ||
      saved.expiresAt.getTime() <= Date.now() ||
      !saved.verificationToken ||
      !saved.verificationTokenExpiresAt
    )
      return null;
    return {
      verificationToken: saved.verificationToken,
      expiresAt: saved.verificationTokenExpiresAt.toISOString(),
      serverNow: new Date().toISOString(),
    };
  };
  if (!active || active.companyId !== input.companyId) {
    const saved = await resumeRiderVerification();
    if (saved) return saved;
    throw Conflict('No active OTP found. Please request a new one.');
  }
  if (active.attempts >= active.maxAttempts) {
    throw Conflict('Too many failed attempts. Please request a new OTP.');
  }

  if (candidateHash !== active.otpHash) {
    await incrementOtpAttemptsRepo(active.id);
    if (input.deliveryRiderId) throw BadRequest('Incorrect code. Check the SMS and try again.');
    throw Unauthorized('Invalid OTP');
  }

  const verificationToken = generateOpaqueToken(24);
  const verificationTtl = input.deliveryRiderId
    ? RIDER_HANDOVER_VERIFICATION_TTL_MS
    : VERIFICATION_TOKEN_TTL_MS;
  const verificationTokenExpiresAt = new Date(Date.now() + verificationTtl);
  const verified = await markOtpVerifiedRepo(active.id, {
    verificationToken,
    verificationTokenExpiresAt,
  });
  if (!verified) {
    const saved = await resumeRiderVerification();
    if (saved) return saved;
    throw Conflict('OTP changed or expired. Request a new code.');
  }

  return {
    verificationToken,
    expiresAt: verificationTokenExpiresAt.toISOString(),
    serverNow: new Date().toISOString(),
  };
}

export async function assertReceiverOtpVerifiedSvc(
  input: {
    parcelId: string;
    targetReceiver: TargetReceiver;
    verificationToken: string;
    deliveryRiderId?: string;
  },
  executor?: Parameters<typeof getVerifiedOtpByTokenRepo>[3],
) {
  const verified = await getVerifiedOtpByTokenRepo(
    input.parcelId,
    input.targetReceiver,
    input.verificationToken,
    executor,
    input.deliveryRiderId,
  );
  if (!verified) {
    if (input.deliveryRiderId)
      throw Conflict(
        'Receiver OTP verification required or expired. Request and verify a new code.',
      );
    throw Unauthorized('Receiver OTP verification required or expired. Please re-verify.');
  }
  return verified;
}

export async function consumeReceiverOtpTokenSvc(
  id: string,
  executor?: Parameters<typeof consumeOtpTokenRepo>[1],
) {
  await consumeOtpTokenRepo(id, executor);
}
