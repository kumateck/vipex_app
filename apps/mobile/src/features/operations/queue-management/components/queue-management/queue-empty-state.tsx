import { StyleSheet, View } from 'react-native';
import { AppText } from '@mobile/components/ui/v2';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function QueueEmptyState({ icon, message }: { icon: string; message: string }) {
  const { theme } = useAppearance();
  return (
    <View style={[styles.root, { backgroundColor: theme.colors.cardMuted }]}>
      <View style={[styles.icon, { backgroundColor: theme.colors.card }]}>
        <Ionicons name={icon} size={19} color={theme.colors.textSubtle} />
      </View>
      <AppText variant="footnote" tone="subtle" style={styles.message}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { borderRadius: mobileRadius.md, padding: mobileSpacing.md, alignItems: 'center', gap: 8 },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  message: { ...mobileTextStyles.footnote, textAlign: 'center' },
});
