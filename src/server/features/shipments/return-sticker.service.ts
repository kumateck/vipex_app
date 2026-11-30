import { ParcelStatus } from '@/db/schemas/enums';
import type { AuthUser } from '@/server/plugins/auth';
import { NotFound } from '@/server/utils/http-error';
import { ensureCompanyModuleEnabledSvc } from '../company-modules/service';
import { listParcelsSvc } from './parcel-services/queries';

export async function getReturnStickerSvc(id: string, user: AuthUser) {
  if (!user.companyId || !user.branchId) throw NotFound('Return sticker not found');
  const { data } = await listParcelsSvc({
    parcelId: id,
    companyId: user.companyId,
    limit: 1,
    offset: 0,
  });
  const [parcel] = data;
  if (
    !parcel?.returnTag ||
    parcel.status !== ParcelStatus.RETURN_TO_SOURCE ||
    (parcel.sourceId !== user.branchId && parcel.destinationId !== user.branchId)
  )
    throw NotFound('Return sticker not found');
  await ensureCompanyModuleEnabledSvc(user.companyId, 'sticker_print');
  return {
    returnTag: parcel.returnTag,
    bookingCode: parcel.bookingCode,
    trackingCode: parcel.trackingCode,
    sourceBranch: parcel.sourceName ?? '-',
    currentBranch: parcel.destinationName ?? '-',
    senderName: parcel.senderName ?? '-',
    senderPhone: parcel.senderPhone ?? '-',
    parcelDetails: parcel.parcelDetails,
    returnChargePsw: parcel.returnChargePsw ?? 0,
    callSender: parcel.callSender,
  };
}
