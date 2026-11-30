import { useEffect, useState } from 'react';
import { mobileApiGet, mobileApiPost } from '@mobile/lib/api';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { notifySuccess } from '@mobile/lib/notify';
import { useAuth } from '@mobile/providers/auth-provider';
import { selectComplaintAttachment, type ComplaintAttachment } from '../services/attachments';

const basePath = '/customer-service/tickets';

export function useComplaintTicket() {
  const { withAuth, session } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [bookingCode, setBookingCode] = useState('');
  const [attachments, setAttachments] = useState<ComplaintAttachment[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const branchId = session.user?.branch?.id ?? session.user?.branchId;
  const locationId = session.user?.location?.id ?? session.user?.locationId;

  useEffect(() => {
    let active = true;
    void withAuth((token) =>
      mobileApiGet<{ available: boolean }>({ path: `${basePath}/availability`, token }),
    )
      .then((result) => {
        if (active) setEnabled(result.available);
      })
      .catch(() => {
        if (active) setEnabled(false);
      });
    return () => {
      active = false;
    };
  }, [withAuth]);

  const run = async (action: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      setError(getMobileErrorMessage(cause, 'Try again.'));
    } finally {
      setBusy(false);
    }
  };
  return {
    enabled,
    open,
    setOpen,
    subject,
    setSubject,
    description,
    setDescription,
    bookingCode,
    setBookingCode,
    attachments,
    error,
    busy,
    canSubmit: Boolean(
      subject.trim() || description.trim() || bookingCode.trim() || attachments.length,
    ),
    remove: (index: number) =>
      setAttachments((files) => files.filter((_, position) => position !== index)),
    add: (kind: 'audio' | 'image') =>
      run(async () => {
        const file = await selectComplaintAttachment(kind);
        if (!file) return;
        const size = attachments.reduce((sum, item) => sum + item.sizeBytes, file.sizeBytes);
        if (size > 12 * 1024 * 1024) throw new Error('Attachments must total 12 MB or less.');
        setAttachments((files) => [...files, file]);
      }),
    submit: () =>
      run(async () => {
        await withAuth((token) =>
          mobileApiPost({
            path: basePath,
            token,
            body: {
              channel: 'mobile',
              subject: subject.trim() || undefined,
              description: description.trim() || undefined,
              bookingCode: bookingCode.trim() || undefined,
              branchId,
              locationId,
              attachments: attachments.map((file) => ({
                fileName: file.fileName,
                dataUrl: `data:${file.mimeType};base64,${file.base64}`,
              })),
            },
          }),
        );
        setOpen(false);
        setSubject('');
        setDescription('');
        setBookingCode('');
        setAttachments([]);
        notifySuccess('Complaint ticket submitted.');
      }),
  };
}
