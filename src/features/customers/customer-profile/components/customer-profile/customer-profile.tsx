import { DetailPage } from '@/shared/layout';
import { useCustomerProfile } from '../../hooks';
import { CustomerProfileActions, CustomerProfileBadges } from './customer-profile-header';
import { CustomerProfileTabs } from './customer-profile-tabs';

/** Customer profile: contact header with badges, charts and Edit, then the activity tabs. */
export function CustomerDetailsPage() {
  const profile = useCustomerProfile();
  const { id, customer } = profile;
  const notFound = Boolean(id) && !profile.isLoadingCustomer && !customer;
  const error = !id
    ? new Error('Invalid customer id')
    : notFound
      ? (profile.customerError ?? new Error('Customer not found.'))
      : undefined;

  return (
    <DetailPage
      title={customer?.fullname ?? 'Customer'}
      description={
        customer
          ? `${customer.telephone || '-'}${customer.email ? ` • ${customer.email}` : ''}`
          : undefined
      }
      back={{ to: '/customers', label: 'Customers' }}
      status={customer ? <CustomerProfileBadges customer={customer} /> : null}
      actions={customer ? <CustomerProfileActions customer={customer} profile={profile} /> : null}
      loading={profile.isLoadingCustomer}
      error={error}
      onRetry={id ? () => void profile.refetchCustomer() : undefined}
    >
      {id && customer ? (
        <CustomerProfileTabs id={id} customer={customer} profile={profile} />
      ) : null}
    </DetailPage>
  );
}
