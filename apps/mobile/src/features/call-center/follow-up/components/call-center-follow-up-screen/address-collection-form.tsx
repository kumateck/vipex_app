import { useState } from 'react';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
import { StyleSheet } from 'react-native';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { ParcelSearchRow } from '@mobile/types/parcels';

type Props = {
  parcel: ParcelSearchRow;
  saving: boolean;
  canCollect: boolean;
  onBack: () => void;
  onCall: () => void;
  onSave: (address: string, fee: string) => Promise<void>;
};

export function AddressCollectionForm(props: Props) {
  const [address, setAddress] = useState('');
  const [fee, setFee] = useState('');
  const valid = address.trim().length >= 3 && Number(fee) >= 0;
  return (
    <>
      <Card>
        <AppText variant="title3" style={styles.title}>
          {props.parcel.bookingCode}
        </AppText>
        <AppText variant="subhead" tone="muted" style={styles.text}>
          Receiver: {props.parcel.receiverName ?? '-'} · {props.parcel.receiverPhone ?? '-'}
        </AppText>
        <AppText variant="subhead" tone="muted" style={styles.text}>
          {props.parcel.parcelDetails}
        </AppText>
        <Button
          title="Call receiver"
          variant="secondary"
          disabled={!props.parcel.receiverPhone}
          onPress={props.onCall}
        />
      </Card>
      {props.canCollect ? (
        <Card>
          <TextField
            label="Confirmed delivery address"
            value={address}
            onChangeText={setAddress}
            multiline
            maxLength={255}
            placeholder="House number, street, landmark and area"
          />
          <TextField
            label="Delivery fee (GHS)"
            value={props.parcel.chargeExemptCustomerType != null ? '0' : fee}
            editable={props.parcel.chargeExemptCustomerType == null}
            onChangeText={setFee}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Button
            title="Save address and fee"
            loading={props.saving}
            disabled={!valid}
            onPress={() => void props.onSave(address, fee)}
          />
        </Card>
      ) : (
        <AppText variant="subhead" tone="subtle" style={styles.text}>
          You can call the receiver, but `CanMarkDoorstepCalled` is required to save the address and
          fee.
        </AppText>
      )}
      <Button title="Back to follow-up list" variant="ghost" onPress={props.onBack} />
    </>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.title3 },
  text: { ...mobileTextStyles.subhead },
});
