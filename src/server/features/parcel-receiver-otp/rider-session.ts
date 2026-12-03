import { getActiveParcelReceiverOtpRepo, type TargetReceiver } from './repository';

export async function getRiderReceiverOtpSession(input: {
  companyId: string;
  parcelId: string;
  deliveryRiderId: string;
  targetReceiver: TargetReceiver;
}) {
  const { parcelId, targetReceiver, deliveryRiderId } = input;
  const [unverified, verified] = await Promise.all([
    getActiveParcelReceiverOtpRepo(parcelId, targetReceiver, deliveryRiderId),
    getActiveParcelReceiverOtpRepo(parcelId, targetReceiver, deliveryRiderId, true),
  ]);
  const otp = unverified ?? verified;
  if (!otp || otp.companyId !== input.companyId) return null;
  return {
    expiresAt: (otp.verificationTokenExpiresAt ?? otp.expiresAt).toISOString(),
    verificationToken: otp.verificationToken ?? undefined,
    resendAvailableAt: new Date(otp.createdAt.getTime() + 60_000).toISOString(),
    serverNow: new Date().toISOString(),
  };
}
