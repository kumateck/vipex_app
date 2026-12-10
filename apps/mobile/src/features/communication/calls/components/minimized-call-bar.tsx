import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@mobile/components/ui/v2';
import type { CallController } from '../hooks/use-call-controller';
import { useCallStage } from '../hooks/use-call-stage';
import { CALL_COLORS } from './call-colors';

/** A green strip over the app while a minimised call runs; tap to go back to the call. */
export const MinimizedCallBar = memo(function MinimizedCallBar({
  controller,
}: {
  controller: CallController;
}) {
  const insets = useSafeAreaInsets();
  const stage = useCallStage(controller);
  if (!controller.active || !controller.minimized) return null;
  return (
    <Pressable
      onPress={() => controller.setMinimized(false)}
      accessibilityRole="button"
      accessibilityLabel={`Return to call with ${controller.active.context.title}, ${stage.status}`}
      style={[styles.bar, { paddingTop: insets.top + 6 }]}
    >
      <Ionicons name="call" size={16} color={CALL_COLORS.text} />
      <AppText variant="subhead" weight="600" numberOfLines={1} style={styles.text}>
        Return to call · {stage.status}
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 8,
    backgroundColor: CALL_COLORS.answer,
  },
  text: { color: CALL_COLORS.text, flexShrink: 1 },
});
