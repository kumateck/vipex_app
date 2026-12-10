import { memo, useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View, type ListRenderItem } from 'react-native';
import { Button, EmptyState, SegmentedControl, SkeletonRows } from '@mobile/components/ui/v2';
import { router } from '@mobile/navigation/router-compat';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useMeetings } from '../hooks/use-meetings';
import type { Meeting, MeetingScope } from '../types/meeting.types';
import { JoinCodeSheet } from './join-code-sheet';
import { MeetingRow } from './meeting-row';

const SCOPES = [
  { value: 'upcoming' as MeetingScope, label: 'Upcoming' },
  { value: 'past' as MeetingScope, label: 'Past' },
];

function openMeeting(meeting: Meeting) {
  router.push({
    pathname: '/communication/meeting/[meetingId]',
    params: { meetingId: meeting.id },
  } as never);
}

function joinByCode(code: string) {
  router.push({ pathname: '/communication/meet/[code]', params: { code } } as never);
}

/** The Meetings view of the Workplace directory: upcoming and past meetings, and join by code. */
export const MeetingsPane = memo(function MeetingsPane() {
  const { theme } = useAppearance();
  const list = useMeetings();
  const [joinOpen, setJoinOpen] = useState(false);
  const renderItem = useCallback<ListRenderItem<Meeting>>(
    ({ item }) => <MeetingRow meeting={item} onOpen={openMeeting} />,
    [],
  );
  const join = useCallback((code: string) => {
    setJoinOpen(false);
    joinByCode(code);
  }, []);
  const upcoming = list.scope === 'upcoming';
  return (
    <View style={styles.root}>
      <View style={styles.tools}>
        <View style={styles.scopes}>
          <SegmentedControl
            segments={SCOPES}
            value={list.scope}
            onChange={list.setScope}
            label="Meetings to show"
          />
        </View>
        <Button
          title="Join"
          icon="enter-outline"
          size="sm"
          variant="secondary"
          onPress={() => setJoinOpen(true)}
        />
      </View>
      {list.loading && !list.meetings.length ? (
        <SkeletonRows />
      ) : (
        <FlatList
          data={list.meetings}
          keyExtractor={(meeting) => meeting.id}
          renderItem={renderItem}
          contentContainerStyle={list.meetings.length ? undefined : styles.empty}
          refreshControl={
            <RefreshControl
              refreshing={list.loading}
              onRefresh={() => void list.reload()}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            list.error ? (
              <EmptyState
                icon="cloud-offline-outline"
                title="Meetings did not load"
                message={list.error}
                actionLabel="Try again"
                onAction={() => void list.reload()}
              />
            ) : (
              <EmptyState
                icon="calendar-outline"
                title={upcoming ? 'No upcoming meetings' : 'No past meetings'}
                message={
                  upcoming
                    ? 'Meetings you host or are invited to show here. Schedule them on the web app.'
                    : 'Meetings that ended or were cancelled show here.'
                }
              />
            )
          }
        />
      )}
      <JoinCodeSheet visible={joinOpen} onClose={() => setJoinOpen(false)} onJoin={join} />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  tools: { flexDirection: 'row', alignItems: 'center', paddingRight: 16, paddingTop: 10 },
  scopes: { flex: 1 },
  empty: { flexGrow: 1, justifyContent: 'center' },
});
