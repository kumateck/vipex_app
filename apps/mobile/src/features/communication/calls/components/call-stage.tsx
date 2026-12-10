import { memo } from 'react';
import { Modal, Pressable, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Avatar } from '@mobile/components/ui/v2';
import type { CallController } from '../hooks/use-call-controller';
import { useCallStage } from '../hooks/use-call-stage';
import { CALL_COLORS } from './call-colors';
import { CallControls } from './call-controls';
import { CallTile } from './call-tile';

type Props = { controller: CallController };

/** The call itself: who is on it, the status or timer, and the call controls. */
export const CallStage = memo(function CallStage({ controller }: Props) {
  const insets = useSafeAreaInsets();
  const stage = useCallStage(controller);
  const { active, media } = controller;
  if (!active) return null;
  const { context } = active;
  const others = stage.tiles.filter((tile) => !tile.isLocal);
  const me = stage.tiles.find((tile) => tile.isLocal);
  const waiting = others.length === 0;
  const minimize = () => controller.setMinimized(true);

  return (
    <Modal
      visible={!controller.minimized}
      animationType="slide"
      onRequestClose={minimize}
      statusBarTranslucent
    >
      <StatusBar barStyle="light-content" />
      <View
        style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.top}>
          <Pressable
            onPress={minimize}
            accessibilityRole="button"
            accessibilityLabel="Minimise call"
            hitSlop={8}
            style={styles.back}
          >
            <Ionicons name="chevron-down" size={26} color={CALL_COLORS.text} />
          </Pressable>
          <View style={styles.heading} accessible accessibilityLiveRegion="polite">
            <AppText variant="headline" numberOfLines={1} style={styles.title}>
              {context.title}
            </AppText>
            <AppText variant="footnote" style={styles.status}>
              {stage.status}
            </AppText>
          </View>
          <View style={styles.spacer} />
        </View>
        {waiting ? (
          <View style={styles.waiting}>
            <Avatar name={context.title} size={120} shape={context.isGroup ? 'square' : 'circle'} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.grid}>
            {others.map((tile) => (
              <View key={tile.userId} style={others.length > 1 ? styles.half : styles.full}>
                <CallTile
                  name={tile.name}
                  track={media.videoTracks[tile.userId]}
                  muted={tile.muted}
                />
              </View>
            ))}
          </ScrollView>
        )}
        {me && !media.isVideoOff ? (
          <View style={[styles.self, { top: insets.top + 64 }]}>
            <CallTile
              name={me.name}
              track={media.videoTracks[me.userId]}
              muted={me.muted}
              mirror
              compact
            />
          </View>
        ) : null}
        <CallControls
          isMuted={media.isMuted}
          isVideoOff={media.isVideoOff}
          speakerOn={media.speakerOn}
          onToggleMute={() => void controller.toggleMute()}
          onToggleSpeaker={() => void controller.toggleSpeaker()}
          onToggleCamera={() => void controller.toggleCamera()}
          onHangUp={() => void controller.leave()}
        />
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: CALL_COLORS.stage, gap: 16 },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  heading: { flex: 1, alignItems: 'center' },
  title: { color: CALL_COLORS.text },
  status: { color: CALL_COLORS.textMuted },
  spacer: { width: 44 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12 },
  full: { width: '100%', flexGrow: 1 },
  half: { width: '48.5%', aspectRatio: 0.8 },
  self: { position: 'absolute', right: 16 },
});
