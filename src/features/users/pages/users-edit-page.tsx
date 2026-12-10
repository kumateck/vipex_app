import { useParams } from 'react-router-dom';
import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { useGetUserQuery } from '../api/users.api';
import { UserForm } from '../components/user-form';
import { UserFormSkeleton } from '../components/user-form-skeleton';
import { useUpdateUserAction } from '../hooks/use-user-actions';

const BACK = { to: '/users', label: 'Users' };

export function UsersEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: user, isLoading, error, refetch } = useGetUserQuery(id ?? '', { skip: !id });
  const { onSubmit, isSubmitting } = useUpdateUserAction(id ?? '');

  if (!id || error || isLoading || !user) {
    return (
      <PageShell width="form">
        <PageHeader title="Edit user" back={BACK} />
        {!id ? (
          <PageError error={new Error('Invalid user id')} title="User not found" />
        ) : error ? (
          <PageError error={error} onRetry={() => void refetch()} />
        ) : (
          <UserFormSkeleton />
        )}
      </PageShell>
    );
  }

  return (
    <UserForm
      mode="edit"
      initialData={user}
      onSubmit={onSubmit}
      isSubmitting={isSubmitting}
      title="Edit user"
      submitButtonText="Save changes"
    />
  );
}
