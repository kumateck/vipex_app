import { useParams } from 'react-router-dom';
import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { useGetBranchQuery } from '../api/branches.api';
import { BranchForm } from '../components/branch-form';
import { BranchFormSkeleton } from '../components/branch-form-skeleton';
import { useUpdateBranchAction } from '../hooks/use-branch-actions';

const BACK = { to: '/branches', label: 'Branches' };

export function BranchesEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: branch, isLoading, error, refetch } = useGetBranchQuery(id ?? '', { skip: !id });
  const { onSubmit, isSubmitting } = useUpdateBranchAction(id ?? '');

  if (!id || error || isLoading || !branch) {
    return (
      <PageShell width="form">
        <PageHeader title="Edit branch" back={BACK} />
        {!id ? (
          <PageError error={new Error('Invalid branch id')} title="Branch not found" />
        ) : error ? (
          <PageError error={error} onRetry={() => void refetch()} />
        ) : (
          <BranchFormSkeleton />
        )}
      </PageShell>
    );
  }

  return (
    <BranchForm
      mode="edit"
      initialData={branch}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
      title="Edit branch"
      submitButtonText="Save changes"
    />
  );
}
