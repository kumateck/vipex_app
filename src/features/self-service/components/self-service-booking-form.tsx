import type { SubmitSelfServiceDraftResponse } from '../api/self-service-public.api';
import { useEffect, useRef } from 'react';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion';
import { useWatch } from 'react-hook-form';
import { Form } from '@/components/ui/form';
import { useSelfServiceGuidedFlow } from '../hooks/use-self-service-guided-flow';
import { SelfServiceBookingSuccess } from './self-service-booking-success';
import { SelfServiceProgress } from './self-service-progress';
import { SelfServiceStageContent } from './self-service-stage-content';

type SelfServiceBookingFormProps = {
  branchId: string;
  branchName: string;
  sessionToken: string;
  onSessionConsumed: (response: SubmitSelfServiceDraftResponse) => void;
  onNewBooking: () => void;
  onSessionExpired: () => void;
};

const STAGE_TRANSITION = { duration: 0.32, ease: [0.22, 1, 0.36, 1] } as const;

const stageVariants = {
  enter: (direction: 1 | -1) => ({ opacity: 0, y: direction > 0 ? 34 : -34 }),
  center: { opacity: 1, y: 0 },
  exit: (direction: 1 | -1) => ({ opacity: 0, y: direction > 0 ? -26 : 26 }),
};

export function SelfServiceBookingForm({
  branchId,
  branchName,
  sessionToken,
  onSessionConsumed,
  onSessionExpired,
  onNewBooking,
}: SelfServiceBookingFormProps) {
  const prefersReducedMotion = useReducedMotion();
  const flowRootRef = useRef<HTMLDivElement>(null);
  const flow = useSelfServiceGuidedFlow(branchId, sessionToken, onSessionConsumed, onSessionExpired);
  const { form, stage, direction, submission } = flow;
  const mode = useWatch({ control: form.control, name: 'mode' });

  useEffect(() => {
    const scrollContainer = flowRootRef.current?.closest<HTMLElement>(
      '[data-self-service-scroll-container]',
    );
    scrollContainer?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [stage]);

  if (submission) {
    return (
      <SelfServiceBookingSuccess
        branchId={branchId}
        branchName={branchName}
        sessionToken={sessionToken}
        submission={submission}
        entries={flow.receivers.entries}
        onNewBooking={onNewBooking}
      />
    );
  }

  return (
    <LazyMotion features={domAnimation}>
      <Form {...form}>
        <div
          ref={flowRootRef}
          className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-hidden"
        >
          <SelfServiceProgress stage={stage} mode={mode} />
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <m.div
              key={stage}
              custom={direction}
              variants={prefersReducedMotion ? undefined : stageVariants}
              initial={prefersReducedMotion ? false : 'enter'}
              animate="center"
              exit={prefersReducedMotion ? undefined : 'exit'}
              transition={prefersReducedMotion ? { duration: 0 } : STAGE_TRANSITION}
              className="flex min-w-0 max-w-full flex-1 flex-col overflow-x-hidden"
            >
              <SelfServiceStageContent
                flow={flow}
                branchId={branchId}
                sessionToken={sessionToken}
              />
            </m.div>
          </AnimatePresence>
        </div>
      </Form>
    </LazyMotion>
  );
}
