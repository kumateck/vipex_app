import type { FormEventHandler, ReactNode } from 'react';
import { FormActionBar } from './form-section';
import { PageError } from './page-error';
import { PageHeader, type PageHeaderProps } from './page-header';
import { PageShell, type PageWidth } from './page-shell';

export interface FormPageProps extends PageHeaderProps {
  /** Wraps the sections in a <form>; pass React Hook Form's `handleSubmit(onValid)`. */
  onSubmit?: FormEventHandler<HTMLFormElement>;
  /** `FormSection`s. */
  children: ReactNode;
  /** Cancel and Save buttons for the fixed action bar (primary last). */
  footerActions: ReactNode;
  footerNote?: ReactNode;
  /** A load failure (edit pages) shown instead of the form. */
  error?: unknown;
  onRetry?: () => void;
  /** Page column width; `form` (default) suits most forms, `wide` suits two-column work forms. */
  width?: PageWidth;
}

/** Create or edit page: back link and title, sections, and a fixed action bar. */
export function FormPage({
  onSubmit,
  children,
  footerActions,
  footerNote,
  error,
  onRetry,
  width = 'form',
  ...header
}: FormPageProps) {
  const body = (
    <>
      <div className="space-y-layout">{children}</div>
      <FormActionBar note={footerNote}>{footerActions}</FormActionBar>
    </>
  );
  let content: ReactNode = body;
  if (error) content = <PageError error={error} onRetry={onRetry} />;
  else if (onSubmit) {
    content = (
      <form noValidate onSubmit={onSubmit} className="space-y-layout">
        {body}
      </form>
    );
  }
  return (
    <PageShell width={width} className="pb-0">
      <PageHeader {...header} />
      {content}
    </PageShell>
  );
}
