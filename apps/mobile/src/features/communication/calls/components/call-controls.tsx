import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { CALL_COLORS } from './call-colors';
import { CallRoundButton } from './call-round-button';

type Props = {
  isMuted: boolean;
  isVideoOff: boolean;
  speakerOn: boolean;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onToggleCamera: () => void;
  onHangUp: () => void;
};

/** Mute, speaker, camera and hang up. */
export const CallControls = memo(function CallControls(props: Props) {
  return (
    <View style={styles.row}>
      <CallRoundButton
        icon={props.isMuted ? 'mic-off' : 'mic'}
        label={props.isMuted ? 'Unmute' : 'Mute'}
        active={props.isMuted}
        onPress={props.onToggleMute}
      />
      <CallRoundButton
        icon={props.speakerOn ? 'volume-high' : 'volume-medium'}
        label="Speaker"
        active={props.speakerOn}
        onPress={props.onToggleSpeaker}
      />
      <CallRoundButton
        icon={props.isVideoOff ? 'videocam-off' : 'videocam'}
        label={props.isVideoOff ? 'Camera on' : 'Camera off'}
        active={!props.isVideoOff}
        onPress={props.onToggleCamera}
      />
      <CallRoundButton
        icon="call"
        label="End"
        color={CALL_COLORS.hangUp}
        hangUp
        onPress={props.onHangUp}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-start' },
});
