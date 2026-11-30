import { useState } from 'react';
import RNPrint from 'react-native-print';
import { mobileApiGet, mobileApiPost } from '@mobile/lib/api';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import { buildReturnStickerHtml, type ReturnSticker } from '@/shared/printing/return-sticker-html';

export function useParcelReturn(parcelId: string, onSaved: () => void) {
  const { withAuth } = useAuth();
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState('');
  const [charge, setCharge] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      notifyError('Return to source', getMobileErrorMessage(error, 'Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return {
    editing,
    setEditing,
    busy,
    reason,
    setReason,
    charge,
    setCharge,
    submit: () =>
      run(async () => {
        const result = await withAuth((token) =>
          mobileApiPost<{ returnTag: string }>({
            token,
            path: `/shipments/parcels/${parcelId}/return-to-source`,
            body: { reason: reason.trim(), returnChargeCedis: charge.trim() || undefined },
          }),
        );
        setEditing(false);
        notifySuccess(`Return tag ${result.returnTag}`, 'Return recorded');
        onSaved();
      }),
    print: () =>
      run(async () => {
        await withAuth(async (token) => {
          const data = await mobileApiGet<ReturnSticker>({
            token,
            path: `/shipments/parcels/${parcelId}/return-sticker`,
          });
          const result: unknown = await RNPrint.print({
            html: buildReturnStickerHtml(data),
            jobName: data.returnTag,
          });
          if (result == null) return;
          await mobileApiPost({
            token,
            path: '/shipments/parcels/sticker-prints',
            body: { bookingCode: data.bookingCode, trackingCode: data.trackingCode, copies: 1 },
          });
        });
      }),
  };
}
