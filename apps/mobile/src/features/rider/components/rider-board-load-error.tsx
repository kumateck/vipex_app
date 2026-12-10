import { View } from 'react-native';
import { AppText, Button, Card } from '@mobile/components/ui/v2';
import { mobileSpacing } from '@mobile/theme/layout';

export function RiderBoardLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card>
      <View style={{ gap: mobileSpacing.sm }}>
        <AppText accessibilityRole="alert" variant="subhead">
          {message}
        </AppText>
        <Button title="Retry" variant="secondary" onPress={onRetry} />
      </View>
    </Card>
  );
}
