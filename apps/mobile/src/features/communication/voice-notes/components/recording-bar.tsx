import { memo, useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { AppText, IconButton } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { formatVoiceTime, MAX_VOICE_NOTE_SEC } from '../utils/voice-note-time';

type Props = {
  elapsedSec: number;
  onCancel: () => void;
};

/** Shown in place of the message field while a voice note records. */
export const RecordingBar = memo(function RecordingBar({ elapsedSec, onCancel }: Props) {
  const { theme } = useAppearance();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 0.25, duration: 600, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [pulse]);

  const remaining = MAX_VOICE_NOTE_SEC - elapsedSec;

  return (
    <View
      style={[styles.bar, { backgroundColor: theme.colors.card }]}
      accessibilityLiveRegion="polite"
    >
      <IconButton icon="trash-outline" label="Delete recording" onPress={onCancel} />
      <Animated.View
        style={[styles.dot, { backgroundColor: theme.colors.danger, opacity: pulse }]}
      />
      <AppText variant="body" weight="600" style={styles.time}>
        {formatVoiceTime(elapsedSec)}
      </AppText>
      <AppText variant="footnote" tone="muted" style={styles.hint} numberOfLines={1}>
        {remaining <= 30 ? `${Math.ceil(remaining)} s left` : 'Recording…'}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    paddingHorizontal: 4,
    minHeight: 48,
    gap: 8,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  time: { fontVariant: ['tabular-nums'] },
  hint: { flex: 1 },
});
