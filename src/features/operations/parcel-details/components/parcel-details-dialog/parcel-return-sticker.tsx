import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/auth-store';
import { buildReturnStickerHtml, type ReturnSticker } from '@/shared/printing/return-sticker-html';
import { getPrintRuntime, printViaDesktop } from '@/features/printing/services/desktop-print';
import { printViaBrowserPopup } from '@/features/printing/services/browser-print';
import type { ParcelFullDetails } from '@/features/operations/parcel/api/parcel.api';
import { useLogParcelStickerPrintMutation } from '@/features/operations/parcel/api/parcel.api';

const { useGetReturnStickerQuery } = api.injectEndpoints({
  endpoints: (builder) => ({
    getReturnSticker: builder.query<ReturnSticker, string>({
      query: (id) => `/shipments/parcels/${id}/return-sticker`,
    }),
  }),
});

export function ParcelReturnSticker({ parcel }: { parcel: ParcelFullDetails['parcel'] }) {
  const branchId = useAuthStore((state) => state.user?.branch?.id);
  const visible =
    Boolean(parcel.returnTag) &&
    (branchId === parcel.sourceId || branchId === parcel.destinationId);
  const { data, isError } = useGetReturnStickerQuery(parcel.id, { skip: !visible });
  const [log] = useLogParcelStickerPrintMutation();
  const print = async () => {
    if (!data) return;
    try {
      const html = buildReturnStickerHtml(data);
      const didPrint =
        getPrintRuntime() === 'desktop'
          ? (
              await printViaDesktop({
                html,
                layout: 'thermal-sticker',
                title: data.returnTag,
                copies: 1,
              })
            ).ok
          : printViaBrowserPopup(html, 'popup');
      if (!didPrint) {
        toast.error('Could not open the return sticker printer');
        return;
      }
      await log({
        bookingCode: data.bookingCode,
        trackingCode: data.trackingCode,
        copies: 1,
      }).unwrap();
    } catch {
      toast.error('Could not complete the return sticker print');
    }
  };
  if (!visible) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <strong>{parcel.returnTag}</strong>
      <Button variant="outline" disabled={!data} onClick={() => void print()}>
        Print return sticker
      </Button>
      {isError ? <span>Return sticker is unavailable.</span> : null}
    </div>
  );
}
