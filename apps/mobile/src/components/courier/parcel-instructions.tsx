import { StyleSheet, Text, View } from 'react-native';

type Props = { callSender?: boolean; homeDeliveryRequested?: boolean };

export function ParcelInstructions({ callSender, homeDeliveryRequested }: Props) {
  if (!callSender && !homeDeliveryRequested) return null;
  return (
    <View style={styles.row}>
      {callSender ? (
        <Text accessibilityLabel="CS. Call the sender before delivery." style={styles.badge}>
          CS · Call sender
        </Text>
      ) : null}
      {homeDeliveryRequested ? <Text style={styles.badge}>Home delivery</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  badge: {
    backgroundColor: '#FFD87A',
    color: '#281800',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
    fontWeight: '800',
    fontSize: 15,
  },
});
