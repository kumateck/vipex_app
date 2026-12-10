import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { useListBranchOptionsQuery } from '@/features/branches/api/branches.api';
import { useListLocationOptionsQuery } from '@/features/locations/api/locations.api';
import { useEntityForm } from '@/shared/forms';
import { useAuthStore } from '@/stores/auth-store';
import { useCreateItSupportTicketMutation } from '../api/it-support.api';

export const NONE = '__none__';

const ticketFormSchema = z.object({
  subject: z.string(),
  description: z.string(),
  priority: z.string(),
  category: z.string(),
  branchId: z.string(),
  locationId: z.string(),
});
export type TicketFormValues = z.infer<typeof ticketFormSchema>;

const DEFAULTS: TicketFormValues = {
  subject: '',
  description: '',
  priority: 'medium',
  category: 'general',
  branchId: NONE,
  locationId: NONE,
};

async function toDataUrl(file: File): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed reading file: ${file.name}`));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsDataURL(file);
  });
}

const orNull = (value: string) => (value === NONE ? null : value);

/** Create ticket: same checks, payload and toasts as before; changing branch clears location. */
export function useItSupportTicketCreate() {
  const navigate = useNavigate();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const form = useEntityForm({ schema: ticketFormSchema, defaultValues: DEFAULTS });
  const [files, setFiles] = useState<File[]>([]);
  const [createTicket] = useCreateItSupportTicketMutation();
  const [subject, branchId] = useWatch({ control: form.control, name: ['subject', 'branchId'] });

  const { data: branchOptions = [] } = useListBranchOptionsQuery(
    companyId ? { companyId } : undefined,
    { skip: !companyId },
  );
  const { data: locationOptions = [] } = useListLocationOptionsQuery(
    companyId ? { companyId, branchId: orNull(branchId) ?? undefined } : undefined,
    { skip: !companyId },
  );

  const previousBranch = useRef(branchId);
  useEffect(() => {
    if (previousBranch.current === branchId) return;
    previousBranch.current = branchId;
    form.setValue('locationId', NONE);
  }, [branchId, form]);

  const backToList = () => navigate('/it-support/tickets');

  const clear = () => {
    form.reset(DEFAULTS);
    setFiles([]);
  };

  const submit = async (values: TicketFormValues) => {
    const fail = (message: string): never => {
      toast.error(message);
      throw new Error(message);
    };
    if (!values.subject.trim()) fail('Subject is required');
    try {
      const attachments = await Promise.all(
        files.map(async (file) => ({ fileName: file.name, dataUrl: await toDataUrl(file) })),
      );
      await createTicket({
        subject: values.subject.trim(),
        description: values.description.trim() || null,
        priority: values.priority,
        category: values.category,
        branchId: orNull(values.branchId),
        locationId: orNull(values.locationId),
        attachments,
      }).unwrap();
    } catch (error) {
      fail(getApplicationErrorMessage(error, '') || 'Failed to create IT support ticket');
    }
    toast.success('IT support ticket created');
    backToList();
  };

  return {
    form,
    files,
    setFiles,
    branchOptions,
    locationOptions,
    canSubmit: Boolean(subject.trim()),
    backToList,
    clear,
    onSubmit: (event?: React.BaseSyntheticEvent) =>
      void form
        .handleSubmit(submit)(event)
        .catch(() => undefined),
  };
}
