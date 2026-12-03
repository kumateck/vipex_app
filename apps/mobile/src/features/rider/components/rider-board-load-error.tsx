import { Text, View } from 'react-native';
import { AppButton, AppCard } from '@mobile/components/ui';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing } from '@mobile/theme/layout';

export function RiderBoardLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { theme } = useAppearance();
  return (
    <AppCard>
      <View style={{ gap: mobileSpacing.sm }}>
        <Text accessibilityRole="alert" style={{ color: theme.colors.text }}>
          {message}
        </Text>
        <AppButton title="Retry" variant="tinted" onPress={onRetry} />
      </View>
    </AppCard>
  );
}
