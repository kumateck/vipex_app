import { memo, type ReactNode } from 'react';
import type { SelfServiceReceiverEntry } from '../types/self-service-form.types';

type SelfServiceReceiverCardProps = {
  entry: SelfServiceReceiverEntry;
  position: number;
  destinationName: string;
  actions?: ReactNode;
};

/** Summary of one receiver entry, used by the receivers list and the group review. */
export const SelfServiceReceiverCard = memo(function SelfServiceReceiverCard({
  entry,
  position,
  destinationName,
  actions,
}: SelfServiceReceiverCardProps) {
  const value = entry.parcelValue.trim() || '0';
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#ef3340]/15 text-xs font-semibold text-[#ff7279]">
        {position}
      </span>
      <div className="min-w-0 flex-1 space-y-0.5 text-sm">
        <p className="break-words font-semibold text-white">{entry.receiver.fullname}</p>
        <p className="text-white/55">
          {entry.receiver.phone}
          {entry.receiver.phone2 ? ` / ${entry.receiver.phone2}` : ''}
        </p>
        <p className="break-words text-white/55">
          {destinationName} · {entry.parcelContent.trim()} · GH₵{value}
        </p>
      </div>
      {actions ? <div className="flex shrink-0 flex-col gap-1">{actions}</div> : null}
    </div>
  );
});
