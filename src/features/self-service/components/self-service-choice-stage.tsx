import type { Control } from 'react-hook-form';
import { User, Users } from 'lucide-react';
import { FormField, FormItem, FormMessage } from '@/components/ui/form';
import { cn } from '@/lib/utils';
import { SELF_SERVICE_MAX_RECEIVERS } from '@/shared/self-service/limits';
import { SelfServiceStageShell } from './self-service-stage-shell';
import type {
  SelfServiceBookingFormValues,
  SelfServiceMode,
} from '../types/self-service-form.types';

type SelfServiceChoiceStageProps = {
  control: Control<SelfServiceBookingFormValues>;
  senderName: string;
  onBack: () => void;
  onNext: () => void;
};

const OPTIONS: Array<{ mode: SelfServiceMode; title: string; detail: string; icon: typeof User }> =
  [
    { mode: 'single', title: 'One receiver', detail: 'One parcel to one person', icon: User },
    {
      mode: 'multiple',
      title: 'Multiple receivers',
      detail: `Up to ${SELF_SERVICE_MAX_RECEIVERS} people, each with their own destination and parcel`,
      icon: Users,
    },
  ];

export function SelfServiceChoiceStage({
  control,
  senderName,
  onBack,
  onNext,
}: SelfServiceChoiceStageProps) {
  return (
    <SelfServiceStageShell
      title="How many people are you sending to?"
      description={senderName ? `Sender: ${senderName}` : undefined}
      onBack={onBack}
      onNext={onNext}
    >
      <FormField
        control={control}
        name="mode"
        rules={{ required: 'Choose one receiver or multiple receivers' }}
        render={({ field }) => (
          <FormItem>
            <div role="radiogroup" aria-label="Number of receivers" className="space-y-3">
              {OPTIONS.map(({ mode, title, detail, icon: Icon }) => {
                const selected = field.value === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => field.onChange(mode)}
                    className={cn(
                      'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors',
                      selected
                        ? 'border-[#ef3340] bg-[#ef3340]/10'
                        : 'border-white/12 bg-white/[0.05] hover:bg-white/[0.08]',
                    )}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ef3340]/15 text-[#ff7279]">
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-white">{title}</span>
                      <span className="block text-sm leading-5 text-white/50">{detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
    </SelfServiceStageShell>
  );
}
