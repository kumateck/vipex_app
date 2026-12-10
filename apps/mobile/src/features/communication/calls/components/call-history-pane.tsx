import { memo, useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View, type ListRenderItem } from 'react-native';
import {
  Button,
  EmptyState,
  SearchField,
  SegmentedControl,
  SkeletonRows,
} from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { CommunicationThread } from '@mobile/types/communication';
import { useCallHistory, type CallHistoryRow as Row } from '../hooks/use-call-history';
import { CALL_HISTORY_FILTERS } from '../utils/call-history';
import { CallHistoryRow } from './call-history-row';
import { NewCallSheet } from './new-call-sheet';

type Props = { onOpenThread: (thread: CommunicationThread) => void };

const EMPTY_TEXT = {
  all: 'Calls you make and receive show here.',
  incoming: 'No incoming calls.',
  outgoing: 'No outgoing calls.',
  missed: 'No missed calls.',
} as const;

/** The Calls view of the Workplace directory: search, filter and call history rows. */
export const CallHistoryPane = memo(function CallHistoryPane({ onOpenThread }: Props) {
  const { theme } = useAppearance();
  const history = useCallHistory();
  const [newCallOpen, setNewCallOpen] = useState(false);
  const open = useCallback((row: Row) => row.thread && onOpenThread(row.thread), [onOpenThread]);
  const renderItem = useCallback<ListRenderItem<Row>>(
    ({ item }) => (
      <CallHistoryRow
        row={item}
        disabled={history.inCall}
        onOpen={open}
        onCallBack={history.callBack}
      />
    ),
    [history.callBack, history.inCall, open],
  );
  const searching = Boolean(history.search.trim());
  return (
    <View style={styles.root}>
      <View style={styles.tools}>
        <View style={styles.searchRow}>
          <View style={styles.search}>
            <SearchField
              value={history.search}
              onChangeText={history.setSearch}
              placeholder="Search calls"
            />
          </View>
          <Button
            title="New call"
            icon="add"
            size="sm"
            onPress={() => setNewCallOpen(true)}
            disabled={history.inCall}
          />
        </View>
        <SegmentedControl
          segments={CALL_HISTORY_FILTERS}
          value={history.filter}
          onChange={history.setFilter}
          label="Call filters"
        />
      </View>
      {history.loading && !history.total ? (
        <SkeletonRows />
      ) : (
        <FlatList
          data={history.rows}
          keyExtractor={(row) => row.call.id}
          renderItem={renderItem}
          contentContainerStyle={history.rows.length ? undefined : styles.empty}
          refreshControl={
            <RefreshControl
              refreshing={history.loading}
              onRefresh={() => void history.reload()}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            history.error ? (
              <EmptyState
                icon="cloud-offline-outline"
                title="Call history did not load"
                message={history.error}
                actionLabel="Try again"
                onAction={() => void history.reload()}
              />
            ) : (
              <EmptyState
                icon="call-outline"
                title={searching ? 'No matching calls' : 'No calls yet'}
                message={searching ? 'Try another name.' : EMPTY_TEXT[history.filter]}
              />
            )
          }
        />
      )}
      <NewCallSheet visible={newCallOpen} onClose={() => setNewCallOpen(false)} />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  tools: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: { flex: 1 },
  empty: { flexGrow: 1, justifyContent: 'center' },
});
