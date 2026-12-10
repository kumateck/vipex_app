import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { VideoTrack, type TrackReference } from '@livekit/react-native';
import { AppText, Avatar } from '@mobile/components/ui/v2';
import { CALL_COLORS } from './call-colors';

type Props = {
  name: string;
  track: unknown;
  muted: boolean;
  mirror?: boolean;
  compact?: boolean;
};

/** One person in the call: their camera when it is on, otherwise their avatar. */
export const CallTile = memo(function CallTile({ name, track, muted, mirror, compact }: Props) {
  return (
    <View style={[styles.tile, compact ? styles.compact : null]}>
      {track ? (
        <VideoTrack
          trackRef={track as TrackReference}
          style={StyleSheet.absoluteFill}
          objectFit="cover"
          mirror={mirror}
        />
      ) : (
        <Avatar name={name} size={compact ? 48 : 88} />
      )}
      <View style={styles.label}>
        {muted ? <Ionicons name="mic-off" size={14} color={CALL_COLORS.text} /> : null}
        <AppText variant="caption1" numberOfLines={1} style={styles.name}>
          {name}
        </AppText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 160,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: CALL_COLORS.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { flex: 0, width: 110, height: 150, minHeight: 0 },
  label: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  name: { color: CALL_COLORS.text, flexShrink: 1 },
});
