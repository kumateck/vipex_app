import {
  AppText,
  Button,
  EmptyState,
  PageHeader,
  Screen,
  SkeletonCard,
} from '@mobile/components/ui/v2';
import { useAuth } from '@mobile/providers/auth-provider';
import {
  canCompleteSelfServiceBookings,
  canViewSelfServiceBookings,
} from '@mobile/lib/permissions';
import { useSelfServiceAgent } from '../../hooks';
import { SelfServiceCompletionForm } from './self-service-completion-form';
import { SelfServiceDraftCard } from './self-service-draft-card';
import { SelfServiceDraftsSearch } from './self-service-drafts-search';
import { SelfServiceCompletedBooking } from './self-service-completed-booking';

export function SelfServiceAgentScreen() {
  const { session } = useAuth();
  const permissions = session.user?.permissions ?? [];
  const canRead = canViewSelfServiceBookings(permissions);
  const canComplete = canCompleteSelfServiceBookings(permissions);
  const workflow = useSelfServiceAgent(canRead, canComplete);

  if (!canRead)
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to view self-service bookings."
        />
      </Screen>
    );

  return (
    <Screen>
      <PageHeader
        title="Self-Service Bookings"
        subtitle="Claim customer drafts and complete them into authoritative parcel bookings."
        actions={<Button title="Refresh" variant="ghost" onPress={() => void workflow.load()} />}
      />
      {workflow.completedBooking ? (
        <SelfServiceCompletedBooking
          completed={workflow.completedBooking}
          onDone={workflow.dismissCompletedBooking}
        />
      ) : workflow.selected ? (
        <SelfServiceCompletionForm
          key={workflow.selected.id}
          draft={workflow.selected}
          saving={workflow.saving}
          canComplete={canComplete}
          ownsClaim={workflow.selected.claimedBy === (session.user?.sub ?? session.user?.id)}
          onRelease={workflow.release}
          onBack={() => workflow.setSelected(null)}
          onClaim={workflow.claim}
          onComplete={workflow.complete}
          onUpdateDraft={workflow.updateDraft}
        />
      ) : (
        <>
          <SelfServiceDraftsSearch value={workflow.search} onChange={workflow.setSearch} />
          {workflow.loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : workflow.visibleDrafts.length ? (
            workflow.visibleDrafts.map((draft) => (
              <SelfServiceDraftCard
                key={draft.id}
                draft={draft}
                disabled={workflow.saving}
                opening={workflow.openingDraftId === draft.id}
                onPress={() => void workflow.open(draft)}
              />
            ))
          ) : (
            <AppText variant="subhead" tone="subtle">
              {workflow.drafts.length
                ? 'No self-service bookings match your search.'
                : 'No pending self-service bookings for your branch.'}
            </AppText>
          )}
        </>
      )}
    </Screen>
  );
}
