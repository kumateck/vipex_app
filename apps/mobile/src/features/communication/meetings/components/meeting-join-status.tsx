import { memo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AppText, Button, ScreenHeader } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { MeetingJoinState } from '../hooks/use-meeting-join';

type Props = {
  title: string;
  state: Exclude<MeetingJoinState, { phase: 'joined' }>;
  onBack: () => void;
  onRetry: (askAgain: boolean) => void;
};

/** Before the room: joining, waiting in the lobby, or why you cannot join. */
export const MeetingJoinStatus = memo(function MeetingJoinStatus({
  title,
  state,
  onBack,
  onRetry,
}: Props) {
  const { theme } = useAppearance();
  const busy = state.phase === 'joining' || state.phase === 'waiting';
  const text = state.phase === 'joining' ? 'Joining…' : state.text;
  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      <ScreenHeader title={title} onBack={onBack} safeTop />
      <View style={styles.body}>
        {busy ? <ActivityIndicator color={theme.colors.primary} /> : null}
        <AppText
          variant="body"
          tone={state.phase === 'error' ? 'danger' : 'default'}
          accessibilityLiveRegion="polite"
          style={styles.text}
        >
          {text}
        </AppText>
        {state.phase === 'declined' ? (
          <Button title="Ask again" onPress={() => onRetry(true)} />
        ) : null}
        {state.phase === 'error' || state.phase === 'left' || state.phase === 'busy' ? (
          <Button
            title={state.phase === 'left' ? 'Join again' : 'Try again'}
            onPress={() => onRetry(false)}
          />
        ) : null}
        <Button
          title={state.phase === 'waiting' ? 'Stop waiting' : 'Back'}
          variant="secondary"
          onPress={onBack}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  text: { textAlign: 'center' },
});
