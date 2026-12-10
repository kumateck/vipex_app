import { lazy, Suspense, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { PhoneCall, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FilterBar, ListPage } from '@/shared/layout';
import { CALL_HISTORY_FILTERS } from './communication-calls-utils';
import { CallHistoryList } from './components/call-history-list';
import { useCallHistory, type CallHistoryRow as Row } from './hooks/use-call-history';

const ConferenceCallDialog = lazy(() =>
  import('./dialogs/conference-call-dialog').then((module) => ({
    default: module.ConferenceCallDialog,
  })),
);

/** Call history: header with New call, search and direction filter, then the call log. */
export function CommunicationCallsPage() {
  const state = useCallHistory();
  const [conferenceOpen, setConferenceOpen] = useState(false);
  const { redial, query } = state;
  const onRedial = useCallback(
    (row: Row) => void redial(row.call, row.call.callType === 'video' ? 'video' : 'audio'),
    [redial],
  );
  const reset = () => {
    state.setSearch('');
    state.setFilter('all');
  };

  return (
    <ListPage
      title="Call history"
      description="Your calls and conference calls. Call back from any row."
      error={query.isError ? query.error : undefined}
      onRetry={() => void query.refetch()}
      actions={
        <>
          <Button variant="outline" asChild>
            <Link to="/communication/chat">Go to chats</Link>
          </Button>
          <Button onClick={() => setConferenceOpen(true)}>
            <PhoneCall className="size-4" aria-hidden="true" />
            New call
          </Button>
        </>
      }
    >
      {conferenceOpen ? (
        <Suspense fallback={null}>
          <ConferenceCallDialog open onOpenChange={setConferenceOpen} />
        </Suspense>
      ) : null}
      <FilterBar
        search={{ value: state.search, onChange: state.setSearch, placeholder: 'Search calls' }}
        onReset={reset}
        active={Boolean(state.search) || state.filter !== 'all'}
      >
        <div role="radiogroup" aria-label="Show calls" className="flex flex-wrap gap-2">
          {CALL_HISTORY_FILTERS.map((item) => (
            <Button
              key={item.value}
              size="sm"
              role="radio"
              aria-checked={state.filter === item.value}
              variant={state.filter === item.value ? 'default' : 'outline'}
              onClick={() => state.setFilter(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Refresh call history"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RotateCcw className="size-4" />
        </Button>
      </FilterBar>
      <CallHistoryList
        rows={state.rows}
        total={state.total}
        isLoading={query.isLoading}
        isSuccess={query.isSuccess}
        search={state.search}
        filter={state.filter}
        startingId={state.startingId}
        locked={Boolean(state.startingId) || Boolean(state.active)}
        onRedial={onRedial}
      />
    </ListPage>
  );
}
