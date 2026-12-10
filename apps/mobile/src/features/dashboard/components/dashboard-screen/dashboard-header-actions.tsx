import { StyleSheet, View } from 'react-native';
import { RegisterDeviceButton } from '@mobile/features/auth/device-registration';
import { mobileSpacing } from '@mobile/theme/layout';

/**
 * Right side of the dashboard header. The register icon disappears once this phone is
 * registered. (The old menu button is gone: its screens are in the Work and Me tabs.)
 */
export function DashboardHeaderActions({ inverted = false }: { inverted?: boolean }) {
  return (
    <View style={styles.row}>
      <RegisterDeviceButton inverted={inverted} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: mobileSpacing.sm,
    marginLeft: mobileSpacing.sm,
  },
});
