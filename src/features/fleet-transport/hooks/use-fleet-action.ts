import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';

interface Unwrappable {
  unwrap: () => Promise<unknown>;
}

/**
 * Runs a fleet mutation with the success and failure toasts the card pages always showed.
 * `success` may depend on the argument (for example "Roster cancelled" vs "Roster marked completed").
 */
export function useFleetAction<TArg>(
  run: (arg: TArg) => Unwrappable,
  success: string | ((arg: TArg) => string),
  failure: string,
) {
  // Keep the newest mutation trigger without changing the returned callback on every render.
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });
  return useCallback(
    async (arg: TArg) => {
      try {
        await runRef.current(arg).unwrap();
        toast.success(typeof success === 'function' ? success(arg) : success);
      } catch (error) {
        toast.error(getApplicationErrorMessage(error, '') || failure);
      }
    },
    [success, failure],
  );
}
