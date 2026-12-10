import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { router } from '@mobile/navigation/router-compat';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function RiderQuickActions({ date }: { date: string }) {
  const { theme } = useAppearance();
  return (
    <Card>
      <View style={styles.heading}>
        <Ionicons name="flash-outline" size={20} color={theme.colors.primary} />
        <AppText variant="headline" style={styles.title}>
          Quick actions
        </AppText>
      </View>
      <AppText variant="footnote" tone="muted" style={styles.body}>
        Continue today&apos;s delivery work or open the full daily operations view.
      </AppText>
      <View style={styles.actions}>
        <Button
          title="View Assigned Deliveries"
          onPress={() => router.push({ pathname: '/(app)/rider-assigned', params: { date } })}
        />
        <Button
          title="Open Rider Operations"
          variant="secondary"
          onPress={() => router.push('/(app)/rider' as never)}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  title: { ...mobileTextStyles.headline },
  body: { ...mobileTextStyles.footnote },
  actions: { gap: mobileSpacing.sm },
});
