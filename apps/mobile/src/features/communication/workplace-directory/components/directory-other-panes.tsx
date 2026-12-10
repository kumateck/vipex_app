import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing } from '@mobile/theme/layout';
import { ChannelsTabPane, RequestsTabPane, UsersTabPane } from '../../components/hub/tabs';
import type { useWorkplaceDirectory } from '../hooks/use-workplace-directory';

type Directory = ReturnType<typeof useWorkplaceDirectory>;

/** Colleagues, Requests and Channels keep their existing panes inside the new directory. */
export function DirectoryOtherPanes({ directory }: { directory: Directory }) {
  const { theme } = useAppearance();
  const { hub, segment, selectForRequest } = directory;
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={hub.loading}
          onRefresh={() => void hub.loadData()}
          tintColor={theme.colors.primary}
        />
      }
    >
      {segment === 'colleagues' ? (
        <UsersTabPane
          userEntries={hub.userEntries}
          selectedRequestTargetId={hub.selectedRequestTargetId}
          startingUserId={hub.startingUserId}
          onOpenThread={hub.openThreadById}
          onSelectForRequest={selectForRequest}
          onStartChat={(entry) => void hub.startDirectChat(entry)}
        />
      ) : null}
      {segment === 'requests' ? (
        <RequestsTabPane
          requestableUsers={hub.requestableUsers}
          selectedRequestTargetId={hub.selectedRequestTargetId}
          requestReasonNote={hub.requestReasonNote}
          isSubmittingRequest={hub.isSubmittingRequest}
          incomingRequests={hub.data.incomingRequests}
          outgoingRequests={hub.data.outgoingRequests}
          decidingRequestId={hub.decidingRequestId}
          onSelectRequestTarget={hub.setSelectedRequestTargetId}
          onChangeReason={hub.setRequestReasonNote}
          onSubmitRequest={() => void hub.submitChatRequest()}
          onDecideRequest={(requestId, approve) => void hub.decideRequest(requestId, approve)}
        />
      ) : null}
      {segment === 'channels' ? (
        <ChannelsTabPane
          textChannels={hub.data.textChannels}
          voiceChannels={hub.data.voiceChannels}
          threadUnreadById={hub.data.threadUnreadById}
          voiceUnreadById={hub.data.voiceUnreadById}
          channelNotifModes={hub.channelNotifModes}
          activeCallByChannelId={hub.activeCallByChannelId}
          callOccupancyByCallId={hub.callOccupancyByCallId}
          joiningChannelId={hub.joiningChannelId}
          onOpenTextChannel={hub.openTextChannel}
          onCycleNotificationMode={(channelId) => void hub.cycleNotificationMode(channelId)}
          onJoinVoice={(channel) => void hub.joinVoice(channel)}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { gap: mobileSpacing.sm, padding: mobileSpacing.lg, paddingBottom: mobileSpacing.xxl },
});
