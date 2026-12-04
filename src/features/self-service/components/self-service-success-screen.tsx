import { Button } from '@/components/ui/button';
import { Check, QrCode } from 'lucide-react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion';
import { SELF_SERVICE_SUBMISSIONS_PER_WINDOW } from '@/shared/self-service/limits';
import { formatSelfServiceGroupCode } from '@/shared/self-service/group-label';

export type SelfServiceSavedParcel = { code: string; receiverName: string; destinationName: string };

type SelfServiceSuccessScreenProps = {
  branchName: string;
  bookingsCompleted: number;
  bookingCode?: string;
  bookingCooldownUntil?: string;
  onNewBooking?: () => void;
  /** Multiple-receiver submissions: the group and one saved parcel per receiver. */
  groupId?: string;
  parcels?: SelfServiceSavedParcel[];
};

export function SelfServiceSuccessScreen({
  branchName,
  bookingsCompleted,
  bookingCode,
  bookingCooldownUntil,
  onNewBooking,
  groupId,
  parcels,
}: SelfServiceSuccessScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const isGroup = Boolean(parcels?.length);

  return (
    <LazyMotion features={domAnimation}>
      <m.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex min-h-[calc(100svh-4rem)] flex-1 items-center justify-center py-10"
      >
        <div className="flex w-full max-w-md flex-col items-center text-center">
          <m.div
            initial={prefersReducedMotion ? false : { scale: 0.6, rotate: -8 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 220, damping: 16, delay: 0.08 }
            }
            className="grid size-20 place-items-center rounded-full border border-emerald-300/25 bg-emerald-300/12 shadow-[0_0_50px_rgba(110,231,183,0.16)]"
          >
            <Check className="size-10 text-emerald-300" strokeWidth={2.5} />
          </m.div>
          <p className="mt-7 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300/75">
            Booking received
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white">
            {isGroup ? `${parcels!.length} parcels booked` : <>You&apos;re all set.</>}
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-6 text-white/50 sm:text-base">
            {isGroup
              ? `Show this screen at the counter. A staff member at ${branchName} will confirm the price and print a sticker for each parcel.`
              : `A staff member at ${branchName} will review the parcel, confirm the price, and contact you to complete the booking.`}
          </p>
          {isGroup ? (
            <ul className="mt-5 w-full space-y-2 text-left" aria-label="Booking codes">
              {parcels!.map((parcel, index) => (
                <li
                  key={parcel.code}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm"
                >
                  <p className="text-white/55">
                    {index + 1}. {parcel.receiverName} · {parcel.destinationName}
                  </p>
                  <p className="break-all font-mono text-white">{parcel.code}</p>
                </li>
              ))}
              {groupId ? (
                <li className="pt-1 text-center text-sm text-white/65">
                  Group code <strong>{formatSelfServiceGroupCode(groupId)}</strong>
                </li>
              ) : null}
            </ul>
          ) : bookingCode ? (
            <p className="mt-5 break-all text-sm text-white">
              Booking code <strong>{bookingCode}</strong>
            </p>
          ) : null}
          <p className="mt-6 text-sm text-white/65">
            {bookingsCompleted} of {SELF_SERVICE_SUBMISSIONS_PER_WINDOW} bookings used for this scan.
          </p>
          {onNewBooking ? (
            <Button type="button" className="mt-5 w-full" onClick={onNewBooking}>
              {isGroup ? 'Book more parcels' : 'New booking'}
            </Button>
          ) : (
            <div className="mt-8 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white/65">
              <QrCode className="size-4 shrink-0 text-[#ff7279]" />
              {bookingCooldownUntil
                ? `This phone number has reached the booking limit. Wait 15 minutes from booking ${SELF_SERVICE_SUBMISSIONS_PER_WINDOW}, then scan the branch QR code again.`
                : 'Scan the branch QR code again to start a new set of bookings.'}
            </div>
          )}
        </div>
      </m.div>
    </LazyMotion>
  );
}
