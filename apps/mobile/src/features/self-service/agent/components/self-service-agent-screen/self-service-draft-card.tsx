import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Card, StatusBadge } from '@mobile/components/ui/v2';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import type { SelfServiceDraft } from '../../types';

type Props = { draft: SelfServiceDraft; disabled: boolean; opening: boolean; onPress: () => void };

export function SelfServiceDraftCard({ draft, disabled, opening, onPress }: Props) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={disabled ? styles.disabled : undefined}>
      <Card>
        <View style={styles.row}>
          <AppText variant="headline" style={styles.title}>
            {draft.parcelContent}
          </AppText>
          <StatusBadge
            label={String(opening ? 'Opening…' : draft.claimedBy ? 'Claimed' : 'Available')}
          />
        </View>
        <AppText variant="subhead" tone="muted" style={styles.text}>
          Sender: {draft.senderFullname} · {draft.senderPhone}
        </AppText>
        <AppText variant="subhead" tone="muted" style={styles.text}>
          Receiver: {draft.receiverFullname} · {draft.receiverPhone}
        </AppText>
        <AppText variant="subhead" tone="muted" style={styles.text}>
          Declared value: GHS {(draft.parcelValuePsw / 100).toFixed(2)}
        </AppText>
        <AppText variant="caption1" tone="subtle" style={styles.meta}>
          Submitted {new Date(draft.createdAt).toLocaleString()}
        </AppText>
        <AppText variant="caption1" tone="subtle" style={styles.meta}>
          Expires {new Date(draft.expiresAt).toLocaleString()}
        </AppText>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  title: { ...mobileTextStyles.headline, flex: 1 },
  text: { ...mobileTextStyles.subhead },
  meta: { ...mobileTextStyles.caption1 },
  disabled: { opacity: 0.65 },
});
