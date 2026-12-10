import type { FormEventHandler, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { FormPage, type PageWidth } from '@/shared/layout';

interface InventoryFormPageProps {
  title: string;
  description?: ReactNode;
  /** Back link; Cancel goes to the same place. */
  back: { to: string; label: string };
  /** React Hook Form's `handleSubmit(onValid)`, or a plain submit handler. */
  onSubmit?: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  /** Label while saving, for example "Creating...". */
  submittingLabel?: string;
  isSubmitting: boolean;
  submitDisabled?: boolean;
  /** Extra buttons before Cancel in the fixed bar. */
  extraActions?: ReactNode;
  footerNote?: ReactNode;
  actions?: ReactNode;
  status?: ReactNode;
  /** Edit pages: the record is still loading. */
  loading?: boolean;
  /** Edit pages: the record failed to load (or the id is invalid). */
  error?: unknown;
  onRetry?: () => void;
  width?: PageWidth;
  children: ReactNode;
}

const loadingBody = (
  <div className="space-y-3" aria-busy="true">
    <Skeleton className="h-9 w-full" />
    <Skeleton className="h-9 w-full" />
    <Skeleton className="h-24 w-full" />
  </div>
);

/** Supply chain create/edit page: FormPage with the fixed Cancel/Save bar. */
export function InventoryFormPage({
  back,
  onSubmit,
  submitLabel,
  submittingLabel,
  isSubmitting,
  submitDisabled = false,
  extraActions,
  loading = false,
  children,
  ...page
}: InventoryFormPageProps) {
  const navigate = useNavigate();
  return (
    <FormPage
      {...page}
      back={back}
      onSubmit={loading ? undefined : onSubmit}
      footerActions={
        <>
          {extraActions}
          <Button type="button" variant="outline" onClick={() => navigate(back.to)}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading || isSubmitting || submitDisabled}>
            {isSubmitting ? <Spinner /> : null}
            {isSubmitting && submittingLabel ? submittingLabel : submitLabel}
          </Button>
        </>
      }
    >
      {loading ? loadingBody : children}
    </FormPage>
  );
}

/** Submit handler for pages that keep plain state: stops the browser submit and runs `save`. */
export function submitWith(save: () => unknown): FormEventHandler<HTMLFormElement> {
  return (event) => {
    event.preventDefault();
    void save();
  };
}
