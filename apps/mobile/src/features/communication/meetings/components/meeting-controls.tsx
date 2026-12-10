import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { CALL_COLORS } from '@mobile/features/communication/calls/components/call-colors';
import { CallRoundButton } from '@mobile/features/communication/calls/components/call-round-button';

type Props = {
  isMuted: boolean;
  isVideoOff: boolean;
  unseenChat: number;
  waiting: number;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onChat: () => void;
  onPeople: () => void;
  onLeave: () => void;
};

const SIZE = 54;

/** Mute, camera, chat, people (with the lobby count for the host) and leave. */
export const MeetingControls = memo(function MeetingControls(props: Props) {
  return (
    <View style={styles.row}>
      <CallRoundButton
        icon={props.isMuted ? 'mic-off' : 'mic'}
        label={props.isMuted ? 'Unmute' : 'Mute'}
        active={props.isMuted}
        size={SIZE}
        onPress={props.onToggleMute}
      />
      <CallRoundButton
        icon={props.isVideoOff ? 'videocam-off' : 'videocam'}
        label={props.isVideoOff ? 'Camera on' : 'Camera off'}
        active={!props.isVideoOff}
        size={SIZE}
        onPress={props.onToggleCamera}
      />
      <CallRoundButton
        icon="chatbubble-ellipses"
        label="Chat"
        size={SIZE}
        badge={props.unseenChat}
        onPress={props.onChat}
      />
      <CallRoundButton
        icon="people"
        label="People"
        size={SIZE}
        badge={props.waiting}
        onPress={props.onPeople}
      />
      <CallRoundButton
        icon="call"
        label="Leave"
        color={CALL_COLORS.hangUp}
        hangUp
        size={SIZE}
        onPress={props.onLeave}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-start' },
});
