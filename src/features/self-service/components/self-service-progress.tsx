import { motion, useReducedMotion } from 'framer-motion';
import {
  SELF_SERVICE_STAGE_LABELS,
  type SelfServiceBookingFormValues,
  type SelfServiceStage,
} from '../types/self-service-form.types';
import { getSelfServiceProgress } from '../utils/self-service-flow';

export function SelfServiceProgress({
  stage,
  mode,
}: {
  stage: SelfServiceStage;
  mode: SelfServiceBookingFormValues['mode'];
}) {
  const { position, total } = getSelfServiceProgress(stage, mode);
  const prefersReducedMotion = useReducedMotion();
  const progress = (position / total) * 100;

  return (
    <div
      role="progressbar"
      aria-label="Booking progress"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={position}
      className="min-w-0 max-w-full space-y-2 overflow-x-hidden pt-4"
    >
      <div className="flex items-center justify-between gap-3 text-xs font-medium">
        <span className="text-white/75">{SELF_SERVICE_STAGE_LABELS[stage]}</span>
        <span className="tabular-nums text-white/40">
          {position} / {total}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-white/10">
        <motion.div
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-[#ef3340] to-[#ff6b6b] shadow-[0_0_16px_rgba(239,51,64,0.45)]"
        />
      </div>
    </div>
  );
}
