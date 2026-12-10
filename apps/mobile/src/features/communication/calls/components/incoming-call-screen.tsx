import { memo } from 'react';
import { Modal, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Avatar } from '@mobile/components/ui/v2';
import type { IncomingCall } from '../hooks/use-incoming-call';
import { CALL_COLORS } from './call-colors';
import { CallRoundButton } from './call-round-button';

type Props = {
  incoming: IncomingCall;
  onAnswer: (video: boolean) => void;
  onDecline: () => void;
};

/** Full screen ring: who is calling, and Decline / Answer (and Video for a video call). */
export const IncomingCallScreen = memo(function IncomingCallScreen({
  incoming,
  onAnswer,
  onDecline,
}: Props) {
  const insets = useSafeAreaInsets();
  const { call, context } = incoming;
  const isVideo = call.callType === 'video';
  const title = context?.title ?? 'Incoming call';
  const kind = isVideo ? 'video call' : 'voice call';
  const subtitle = context?.isGroup
    ? `${context.callerName} is calling the group`
    : `Incoming ${kind}`;
  return (
    <Modal visible animationType="fade" onRequestClose={onDecline} statusBarTranslucent>
      <StatusBar barStyle="light-content" />
      <View
        style={[styles.screen, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 48 }]}
        accessibilityViewIsModal
      >
        <View style={styles.who} accessible accessibilityLiveRegion="assertive">
          <Avatar name={title} size={112} shape={context?.isGroup ? 'square' : 'circle'} />
          <AppText variant="title1" weight="700" numberOfLines={2} style={styles.title}>
            {title}
          </AppText>
          <AppText variant="callout" style={styles.subtitle}>
            {subtitle}
          </AppText>
        </View>
        <View style={[styles.actions, context ? null : styles.loading]}>
          <CallRoundButton
            icon="call"
            label="Decline"
            color={CALL_COLORS.hangUp}
            size={72}
            hangUp
            onPress={onDecline}
          />
          {isVideo ? (
            <CallRoundButton
              icon="videocam"
              label="Video"
              color={CALL_COLORS.answer}
              size={72}
              onPress={() => onAnswer(true)}
            />
          ) : null}
          <CallRoundButton
            icon="call"
            label={isVideo ? 'Voice only' : 'Answer'}
            color={CALL_COLORS.answer}
            size={72}
            onPress={() => onAnswer(false)}
          />
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: CALL_COLORS.stage,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  who: { alignItems: 'center', gap: 12 },
  title: { color: CALL_COLORS.text, textAlign: 'center', marginTop: 12 },
  subtitle: { color: CALL_COLORS.textMuted, textAlign: 'center' },
  loading: { opacity: 0.5 },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly', alignSelf: 'stretch' },
});
