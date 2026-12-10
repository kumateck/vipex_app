import type { FormEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FormPage, FormSection } from '@/shared/layout';

interface Props {
  title: string;
  description?: string;
  /** Back link and Cancel destination. */
  back: { to: string; label: string };
  submitLabel: string;
  saving: boolean;
  /** Called on Save; validation and toasts stay in the page's own handler. */
  onSubmit: () => void | Promise<void>;
  submitDisabled?: boolean;
  sectionTitle?: string;
  columns?: 1 | 2 | 3;
  actions?: ReactNode;
  footerNote?: ReactNode;
  error?: unknown;
  onRetry?: () => void;
  /** Extra sections after the main one. */
  after?: ReactNode;
  children: ReactNode;
}

/** Fleet create/edit page: FormPage header, one field section and the fixed Cancel/Save bar. */
export function FleetFormShell({
  back,
  submitLabel,
  saving,
  onSubmit,
  submitDisabled = false,
  sectionTitle = 'Details',
  columns = 2,
  after,
  children,
  ...page
}: Props) {
  const navigate = useNavigate();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit();
  };
  return (
    <FormPage
      {...page}
      back={back}
      onSubmit={submit}
      footerActions={
        <>
          <Button type="button" variant="outline" onClick={() => navigate(back.to)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || submitDisabled}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <FormSection title={sectionTitle} columns={columns}>
        {children}
      </FormSection>
      {after}
    </FormPage>
  );
}
