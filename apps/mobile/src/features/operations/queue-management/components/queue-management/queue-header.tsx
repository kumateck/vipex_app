import { useNavigation } from '@react-navigation/native';
import { AppText } from '@mobile/components/ui/v2';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function QueueHeader({ branchName }: { branchName: string }) {
  const navigation = useNavigation();
  const { theme } = useAppearance();

  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        onPress={() => navigation.goBack()}
        style={({ pressed }) => [
          styles.menuButton,
          { backgroundColor: theme.colors.card, opacity: pressed ? 0.65 : 1 },
        ]}
      >
        <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
      </Pressable>
      <View style={styles.heading}>
        <AppText variant="title1" style={styles.title}>
          Queue
        </AppText>
        <AppText variant="caption1" tone="subtle" style={styles.subtitle} numberOfLines={1}>
          {branchName === '-' ? 'Pickup operations' : `${branchName} pickup operations`}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm + 2 },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: mobileRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { flex: 1, gap: 1 },
  title: { ...mobileTextStyles.title1, fontWeight: '800' },
  subtitle: { ...mobileTextStyles.caption1 },
});
