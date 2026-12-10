import { StyleSheet } from 'react-native';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
import { ScannerView } from '@mobile/components/courier';
import { mobileTextStyles } from '@mobile/theme/layout';

type ConsignmentScannerCardProps = {
  manualCode: string;
  scanBusy: boolean;
  onChangeManualCode: (value: string) => void;
  onReceive: (code: string) => void | Promise<void>;
};

export function ConsignmentScannerCard({
  manualCode,
  scanBusy,
  onChangeManualCode,
  onReceive,
}: ConsignmentScannerCardProps) {
  const submit = () => {
    const code = manualCode.trim();
    if (!code) return;
    onChangeManualCode('');
    onReceive(code);
  };

  return (
    <Card>
      <AppText variant="headline" style={styles.title}>
        Scanner
      </AppText>
      <ScannerView onCodeScanned={onReceive} processing={scanBusy} />
      {scanBusy ? (
        <AppText variant="subhead" tone="subtle" style={styles.helper}>
          Processing scan...
        </AppText>
      ) : null}
      <TextField
        label="Or type booking code"
        value={manualCode}
        onChangeText={onChangeManualCode}
        placeholder="Booking code"
        autoCapitalize="characters"
      />
      <Button
        title="Receive"
        onPress={submit}
        disabled={scanBusy || manualCode.trim().length === 0}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.headline },
  helper: { ...mobileTextStyles.subhead },
});
