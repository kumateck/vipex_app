import { useCallback, useState } from 'react';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifyError, notifySuccess } from '@mobile/lib/notify';
import { saveImageToPhone } from '../services/save-image';
import type { GalleryImage } from '../types/image-viewer.types';
import { safeImageFileName } from '../utils/gallery';

/** Save on the viewer: one save at a time, with a notice either way. */
export function useSaveImage() {
  const [saving, setSaving] = useState(false);
  const save = useCallback(async (image: GalleryImage) => {
    setSaving(true);
    try {
      await saveImageToPhone(image.url, safeImageFileName(image.name, image.url));
      notifySuccess('Saving to Pictures/VIPEX. Android tells you when it is done.', 'Saving photo');
    } catch (cause) {
      notifyError('Couldn’t save', getMobileErrorMessage(cause, '') || 'The photo was not saved.');
    } finally {
      setSaving(false);
    }
  }, []);
  return { saving, save };
}
