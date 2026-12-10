import { customerTypeLabel } from '@/shared/customers/customer-types';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { mobileTextStyles } from '@mobile/theme/layout';
import type { MobileCustomer, MobileCustomerPatch } from '../../types';

type Props = {
  customer: MobileCustomer;
  canUpdate: boolean;
  saving: boolean;
  onBack: () => void;
  onSave: (patch: MobileCustomerPatch) => Promise<void>;
};

export function MobileCustomerEditForm({ customer, canUpdate, saving, onBack, onSave }: Props) {
  const [fullname, setFullname] = useState(customer.fullname);
  const [telephone, setTelephone] = useState(customer.telephone ?? '');
  const [telephone2, setTelephone2] = useState(customer.telephone2 ?? '');
  const [address, setAddress] = useState(customer.address ?? '');
  const [email, setEmail] = useState(customer.email ?? '');
  const valid = fullname.trim().length > 0 && telephone.trim().length > 0;

  return (
    <>
      <Card>
        <AppText variant="title3" style={styles.title}>
          {customer.fullname}
        </AppText>
        <AppText variant="subhead" tone="muted" style={styles.text}>
          {customerTypeLabel(customer.customerType)} customer
          {customer.creditEligible ? ' · Credit eligible' : ''}
        </AppText>
        <TextField
          label="Full name"
          value={fullname}
          onChangeText={setFullname}
          editable={canUpdate}
          maxLength={255}
        />
        <TextField
          label="Primary phone"
          value={telephone}
          onChangeText={setTelephone}
          editable={canUpdate}
          keyboardType="phone-pad"
        />
        <TextField
          label="Secondary phone"
          value={telephone2}
          onChangeText={setTelephone2}
          editable={canUpdate}
          keyboardType="phone-pad"
        />
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          editable={canUpdate}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextField
          label="Address"
          value={address}
          onChangeText={setAddress}
          editable={canUpdate}
          multiline
          maxLength={255}
        />
        {canUpdate ? (
          <Button
            title="Save contact details"
            loading={saving}
            disabled={!valid}
            onPress={() =>
              void onSave({
                id: customer.id,
                fullname: fullname.trim(),
                telephone: telephone.trim(),
                telephone2: telephone2.trim() || null,
                email: email.trim() || null,
                address: address.trim() || null,
              })
            }
          />
        ) : (
          <AppText variant="subhead" tone="subtle" style={styles.text}>
            Read-only. `CanUpdateCustomers` is required to edit contact details.
          </AppText>
        )}
      </Card>
      <Button title="Back to customers" variant="ghost" onPress={onBack} />
    </>
  );
}

const styles = StyleSheet.create({
  title: { ...mobileTextStyles.title3 },
  text: { ...mobileTextStyles.subhead },
});
