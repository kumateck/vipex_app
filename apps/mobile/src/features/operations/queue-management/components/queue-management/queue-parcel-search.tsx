import { View } from 'react-native';
import { AppText, Button } from '@mobile/components/ui/v2';
import type { useQueueManagement } from '../../hooks';
import { QueueResultsSection } from './queue-results-section';
import { QueueSearchPanel } from './queue-search-panel';

export function QueueParcelSearch({
  queue,
  onRefresh,
  loadingBoards,
}: {
  queue: ReturnType<typeof useQueueManagement>;
  onRefresh: () => void;
  loadingBoards: boolean;
}) {
  const { search, access } = queue;
  const { results } = search;
  return (
    <>
      <QueueSearchPanel
        search={search.search}
        loading={Boolean(results?.loading)}
        loadingBoards={loadingBoards}
        canSearch={access.canReadParcels}
        onChangeSearch={search.setSearch}
        onSearch={() => void search.runSearch()}
        onRefresh={onRefresh}
      />
      {results?.error ? (
        <AppText accessibilityRole="alert" variant="subhead" tone="danger">
          {results.error}
        </AppText>
      ) : (
        <QueueResultsSection
          canSearch={access.canReadParcels}
          hasSearch={Boolean(results)}
          loading={Boolean(results?.loading)}
          rows={results?.rows ?? []}
          canIssueTicket={access.canIssueTicket}
          getIssuedCode={(id) => queue.issuance.getTicket(id)?.queueCode}
          isIssuing={queue.issuance.isIssuing}
          onIssue={(parcel) => void queue.issuance.issue(parcel)}
          onOpenTicket={queue.issuance.showTicket}
          onSelect={(parcel) => void queue.selectParcel(parcel)}
        />
      )}
      {results && results.totalPages > 1 ? (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Button
            title="Previous"
            variant="secondary"
            disabled={results.loading || results.page <= 1}
            onPress={() => void search.changePage(results.page - 1)}
          />
          <AppText variant="subhead">
            Page {results.page} of {results.totalPages}
          </AppText>
          <Button
            title="Next"
            variant="secondary"
            disabled={results.loading || results.page >= results.totalPages}
            onPress={() => void search.changePage(results.page + 1)}
          />
        </View>
      ) : null}
    </>
  );
}
