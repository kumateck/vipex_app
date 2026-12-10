import { memo, useCallback, useEffect } from 'react';
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button } from '@mobile/components/ui/v2';
import { CALL_COLORS } from '@mobile/features/communication/calls/components/call-colors';
import { CallTile } from '@mobile/features/communication/calls/components/call-tile';
import { useMeetingRoom } from '../hooks/use-meeting-room';
import type { JoinedMeeting } from '../types/meeting.types';
import { MeetingChatSheet } from './meeting-chat-sheet';
import { MeetingControls } from './meeting-controls';
import { MeetingPeopleSheet } from './meeting-people-sheet';

type Props = { meeting: JoinedMeeting; onLeft: () => void };

/** The meeting room: everyone's tiles, the controls, chat and people. */
export const MeetingRoom = memo(function MeetingRoom({ meeting, onLeft }: Props) {
  const insets = useSafeAreaInsets();
  const room = useMeetingRoom(meeting, onLeft);
  const { media, people } = room;
  const others = people.filter((person) => !person.isLocal);
  const me = people.find((person) => person.isLocal);

  const askToLeave = useCallback(() => {
    const options: Parameters<typeof Alert.alert>[2] = [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', onPress: room.leave },
    ];
    if (meeting.isHost) {
      options.push({
        text: 'End for everyone',
        style: 'destructive',
        onPress: () => void room.endForEveryone(),
      });
    }
    Alert.alert('Leave the meeting?', undefined, options);
  }, [meeting.isHost, room]);

  // Android Back asks before leaving, like the End button.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      askToLeave();
      return true;
    });
    return () => sub.remove();
  }, [askToLeave]);

  const statusText =
    room.status === 'connecting'
      ? 'Connecting…'
      : room.status === 'failed'
        ? 'Not connected'
        : `${people.length} ${people.length === 1 ? 'person' : 'people'}`;

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}
    >
      <StatusBar barStyle="light-content" />
      <View style={styles.top}>
        <View style={styles.heading} accessible accessibilityLiveRegion="polite">
          <AppText variant="headline" numberOfLines={1} style={styles.title}>
            {meeting.title}
          </AppText>
          <AppText variant="footnote" style={styles.muted}>
            {statusText}
          </AppText>
        </View>
        <Pressable
          onPress={room.toggleSpeaker}
          accessibilityRole="button"
          accessibilityLabel={media.speakerOn ? 'Use the earpiece' : 'Use the speaker'}
          hitSlop={8}
          style={styles.speaker}
        >
          <Ionicons
            name={media.speakerOn ? 'volume-high' : 'ear-outline'}
            size={24}
            color={CALL_COLORS.text}
          />
        </Pressable>
      </View>
      {room.status === 'failed' ? (
        <View style={styles.center}>
          <AppText variant="body" style={styles.muted}>
            Could not connect to the meeting.
          </AppText>
          <Button title="Try again" onPress={() => void room.retry()} />
        </View>
      ) : others.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="people-outline" size={56} color={CALL_COLORS.textMuted} />
          <AppText variant="body" style={styles.muted}>
            {room.status === 'connected' ? 'Waiting for others to join' : 'Connecting…'}
          </AppText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {others.map((person) => (
            <View key={person.id} style={others.length > 1 ? styles.half : styles.full}>
              <CallTile
                name={person.name}
                track={media.videoTracks[person.id]}
                muted={person.muted}
              />
            </View>
          ))}
        </ScrollView>
      )}
      {me && !media.isVideoOff ? (
        <View style={[styles.self, { top: insets.top + 64 }]}>
          <CallTile
            name={me.name}
            track={media.videoTracks[me.id]}
            muted={me.muted}
            mirror
            compact
          />
        </View>
      ) : null}
      <MeetingControls
        isMuted={media.isMuted}
        isVideoOff={media.isVideoOff}
        unseenChat={room.chat.unseen}
        waiting={room.lobby.waiting.length}
        onToggleMute={room.toggleMute}
        onToggleCamera={room.toggleCamera}
        onChat={() => room.togglePanel('chat')}
        onPeople={() => room.togglePanel('people')}
        onLeave={askToLeave}
      />
      <MeetingChatSheet
        visible={room.panel === 'chat'}
        onClose={room.closePanel}
        chat={room.chat}
      />
      <MeetingPeopleSheet
        visible={room.panel === 'people'}
        onClose={room.closePanel}
        people={people}
        lobby={room.lobby}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: CALL_COLORS.stage, gap: 16 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  heading: { flex: 1 },
  title: { color: CALL_COLORS.text },
  muted: { color: CALL_COLORS.textMuted, textAlign: 'center' },
  speaker: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  grid: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12 },
  full: { width: '100%', flexGrow: 1 },
  half: { width: '48.5%', aspectRatio: 0.8 },
  self: { position: 'absolute', right: 16 },
});
