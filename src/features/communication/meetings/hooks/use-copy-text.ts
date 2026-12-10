import { useCallback } from 'react';
import { toast } from 'sonner';

/** Copies text to the clipboard with a short confirmation. */
export function useCopyText() {
  return useCallback((text: string, label = 'Link copied') => {
    void navigator.clipboard
      .writeText(text)
      .then(() => toast.success(label))
      .catch(() => toast.error('Could not copy to the clipboard'));
  }, []);
}
