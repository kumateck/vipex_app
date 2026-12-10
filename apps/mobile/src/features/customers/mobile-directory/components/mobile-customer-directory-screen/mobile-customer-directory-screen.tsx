import { Pressable, StyleSheet, View } from 'react-native';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Screen,
  SkeletonCard,
  TextField,
} from '@mobile/components/ui/v2';
import { useAuth } from '@mobile/providers/auth-provider';
import { canUpdateCustomers, canViewCustomers } from '@mobile/lib/permissions';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';
import { useMobileCustomerDirectory } from '../../hooks';
import { MobileCustomerEditForm } from './mobile-customer-edit-form';

export function MobileCustomerDirectoryScreen() {
  const { session } = useAuth();
  const permissions = session.user?.permissions ?? [];
  const canRead = canViewCustomers(permissions);
  const canUpdate = canUpdateCustomers(permissions);
  const directory = useMobileCustomerDirectory(canRead, canUpdate);

  if (!canRead)
    return (
      <Screen scrollable={false}>
        <EmptyState
          icon="lock-closed-outline"
          title="Access Denied"
          message="You do not have permission to view customers."
        />
      </Screen>
    );

  return (
    <Screen>
      <PageHeader
        title="Customers"
        subtitle="Search company customers and update limited contact details when permitted."
      />
      {directory.selected ? (
        <MobileCustomerEditForm
          customer={directory.selected}
          canUpdate={canUpdate}
          saving={directory.saving}
          onBack={() => directory.setSelected(null)}
          onSave={directory.save}
        />
      ) : (
        <>
          <View style={styles.row}>
            <View style={styles.flex}>
              <TextField
                value={directory.search}
                onChangeText={directory.setSearch}
                placeholder="Name, phone or email"
              />
            </View>
            <Button title="Search" loading={directory.loading} onPress={directory.submitSearch} />
          </View>
          {directory.loading ? (
            <SkeletonCard />
          ) : directory.customers.length ? (
            directory.customers.map((customer) => (
              <Pressable key={customer.id} onPress={() => directory.setSelected(customer)}>
                <Card>
                  <AppText variant="headline" style={styles.title}>
                    {customer.fullname}
                  </AppText>
                  <AppText variant="subhead" tone="muted" style={styles.text}>
                    {customer.telephone ?? '-'}
                    {customer.telephone2 ? ` · ${customer.telephone2}` : ''}
                  </AppText>
                  {customer.email ? (
                    <AppText variant="subhead" tone="subtle" style={styles.text}>
                      {customer.email}
                    </AppText>
                  ) : null}
                </Card>
              </Pressable>
            ))
          ) : (
            <AppText variant="subhead" tone="subtle" style={styles.text}>
              No customers matched this search.
            </AppText>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  flex: { flex: 1 },
  title: { ...mobileTextStyles.headline },
  text: { ...mobileTextStyles.subhead },
});
