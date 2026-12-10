import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ScreenHeader,
  SearchField,
  SegmentedControl,
  type Segment,
} from '@mobile/components/ui/v2';
import { CallHistoryPane } from '@mobile/features/communication/calls';
import { MeetingsPane } from '@mobile/features/communication/meetings';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { DirectorySegment } from '../types/directory';
import { useWorkplaceDirectory } from '../hooks/use-workplace-directory';
import { ConversationList } from './conversation-list';
import { DirectoryOtherPanes } from './directory-other-panes';

/** The Chats tab: Workplace directory (Dodo layout on VIPEX v2). */
export function WorkplaceDirectoryScreen() {
  const { theme } = useAppearance();
  const directory = useWorkplaceDirectory();
  const { hub, segment, setSegment, query, setQuery, visible, counts } = directory;
  const listSegment = segment === 'chats' || segment === 'groups';

  const segments = useMemo<Segment<DirectorySegment>[]>(
    () => [
      { value: 'chats', label: 'Chats', count: counts.chats },
      { value: 'groups', label: 'Groups', count: counts.groups },
      { value: 'calls', label: 'Calls' },
      { value: 'meetings', label: 'Meetings' },
      { value: 'colleagues', label: 'Colleagues' },
      { value: 'requests', label: 'Requests', count: counts.requests },
      { value: 'channels', label: 'Voice rooms' },
    ],
    [counts],
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      <ScreenHeader title="Workplace" large />
      <View
        style={[
          styles.tools,
          { backgroundColor: theme.colors.bgElevated, borderBottomColor: theme.colors.border },
        ]}
      >
        {listSegment ? (
          <View style={styles.search}>
            <SearchField value={query} onChangeText={setQuery} placeholder="Search chats" />
          </View>
        ) : null}
        <SegmentedControl
          segments={segments}
          value={segment}
          onChange={setSegment}
          label="Conversation views"
        />
      </View>
      {listSegment ? (
        <ConversationList
          rows={visible}
          loading={hub.loading}
          searching={Boolean(query.trim())}
          groupsOnly={segment === 'groups'}
          onRefresh={() => void hub.loadData()}
          onOpen={hub.openThread}
          onFindColleagues={() => setSegment('colleagues')}
        />
      ) : segment === 'calls' ? (
        <CallHistoryPane onOpenThread={hub.openThread} />
      ) : segment === 'meetings' ? (
        <MeetingsPane />
      ) : (
        <DirectoryOtherPanes directory={directory} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  tools: { gap: 8, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  search: { paddingHorizontal: 16, paddingTop: 2 },
});
