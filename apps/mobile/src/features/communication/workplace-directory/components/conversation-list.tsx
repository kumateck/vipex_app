import { memo, useCallback } from 'react';
import { FlatList, RefreshControl, StyleSheet, View, type ListRenderItem } from 'react-native';
import { EmptyState, SkeletonRows } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { CommunicationThread } from '@mobile/types/communication';
import type { DirectoryConversation } from '../types/directory';
import { ConversationRow } from './conversation-row';

type ConversationListProps = {
  rows: DirectoryConversation[];
  loading: boolean;
  searching: boolean;
  groupsOnly: boolean;
  onRefresh: () => void;
  onOpen: (thread: CommunicationThread) => void;
  onFindColleagues: () => void;
};

export const ConversationList = memo(function ConversationList({
  rows,
  loading,
  searching,
  groupsOnly,
  onRefresh,
  onOpen,
  onFindColleagues,
}: ConversationListProps) {
  const { theme } = useAppearance();
  const renderItem = useCallback<ListRenderItem<DirectoryConversation>>(
    ({ item }) => <ConversationRow row={item} onOpen={onOpen} />,
    [onOpen],
  );
  if (loading && !rows.length) return <SkeletonRows />;
  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      contentContainerStyle={rows.length ? undefined : styles.emptyContainer}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={onRefresh}
          tintColor={theme.colors.primary}
        />
      }
      ListEmptyComponent={
        searching ? (
          <EmptyState
            icon="search-outline"
            title="No matches"
            message="Try another name or word."
          />
        ) : (
          <EmptyState
            icon={groupsOnly ? 'people-outline' : 'chatbubbles-outline'}
            title={groupsOnly ? 'No groups yet' : 'No conversations yet'}
            message={groupsOnly ? 'Groups you join appear here.' : 'Start a chat with a colleague.'}
            actionLabel={groupsOnly ? undefined : 'Find colleagues'}
            onAction={groupsOnly ? undefined : onFindColleagues}
          />
        )
      }
    />
  );
});

function Separator() {
  const { theme } = useAppearance();
  return <View style={[styles.separator, { backgroundColor: theme.colors.separator }]} />;
}

const styles = StyleSheet.create({
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 76 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center' },
});
