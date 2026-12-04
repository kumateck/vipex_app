import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  SELF_SERVICE_MAX_RECEIVERS,
  SELF_SERVICE_MIN_GROUP_RECEIVERS,
} from '@/shared/self-service/limits';
import { useSelfServiceDestinationNames } from '../hooks/use-self-service-destination-names';
import type { SelfServiceReceiverEntry } from '../types/self-service-form.types';
import { SelfServiceReceiverCard } from './self-service-receiver-card';
import { SelfServiceStageShell } from './self-service-stage-shell';

type SelfServiceReceiversStageProps = {
  branchId: string;
  sessionToken: string;
  senderName: string;
  entries: SelfServiceReceiverEntry[];
  onAdd: () => void;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
  onSwitchToSingle: () => void;
  onBack: () => void;
  onNext: () => void;
};

const ICON_BUTTON =
  'size-8 rounded-full text-white/60 hover:bg-white/10 hover:text-white focus-visible:ring-white/20';

export function SelfServiceReceiversStage({
  branchId,
  sessionToken,
  senderName,
  entries,
  onAdd,
  onEdit,
  onRemove,
  onSwitchToSingle,
  onBack,
  onNext,
}: SelfServiceReceiversStageProps) {
  const names = useSelfServiceDestinationNames(branchId, sessionToken);
  const remaining = SELF_SERVICE_MAX_RECEIVERS - entries.length;
  const enough = entries.length >= SELF_SERVICE_MIN_GROUP_RECEIVERS;

  return (
    <SelfServiceStageShell
      title="Who are you sending to?"
      description={`Sender: ${senderName}`}
      onBack={onBack}
      onNext={onNext}
      nextLabel={enough ? `Review ${entries.length} parcels` : 'Review'}
    >
      <div className="space-y-3">
        {entries.map((entry, index) => (
          <SelfServiceReceiverCard
            key={`${index}-${entry.receiver.phone}`}
            entry={entry}
            position={index + 1}
            destinationName={names.get(entry.destinationBranchId) ?? '—'}
            actions={
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={ICON_BUTTON}
                  aria-label={`Edit receiver ${index + 1}`}
                  onClick={() => onEdit(index)}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={ICON_BUTTON}
                  aria-label={`Remove receiver ${index + 1}`}
                  onClick={() => onRemove(index)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </>
            }
          />
        ))}
        {remaining > 0 ? (
          <button
            type="button"
            onClick={onAdd}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 p-4 text-sm font-medium text-[#ff7279] hover:bg-white/[0.04]"
          >
            <Plus className="size-4" />
            Add receiver · {remaining} more allowed
          </button>
        ) : (
          <p className="text-center text-sm text-white/50">
            You've added the maximum of {SELF_SERVICE_MAX_RECEIVERS} receivers.
          </p>
        )}
        {entries.length === 1 ? (
          <div className="space-y-2 pt-1 text-center text-sm text-white/55">
            <p>Add at least one more receiver, or continue with just this one.</p>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-[#ff8087] hover:text-[#ff9ca1]"
              onClick={onSwitchToSingle}
            >
              Send to one receiver instead
            </Button>
          </div>
        ) : null}
      </div>
    </SelfServiceStageShell>
  );
}
