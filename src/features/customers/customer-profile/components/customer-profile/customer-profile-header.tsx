import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Customer } from '@/features/customers/api';
import { CustomerChartsDrawer } from '@/features/customers/components/details/customer-charts-drawer';
import { customerTypeLabel } from '@/shared/customers/customer-types';
import type { CustomerProfileModel } from '../../hooks/use-customer-profile';

/** Customer type and credit badges next to the name. */
export function CustomerProfileBadges({ customer }: { customer: Customer }) {
  return (
    <>
      <Badge variant="outline">{customerTypeLabel(customer.customerType)}</Badge>
      {customer.creditEligible ? (
        <Badge>Credit Eligible</Badge>
      ) : (
        <Badge variant="secondary">No Credit</Badge>
      )}
    </>
  );
}

/** Header actions: yearly charts and Edit (primary, last). */
export function CustomerProfileActions({
  customer,
  profile,
}: {
  customer: Customer;
  profile: CustomerProfileModel;
}) {
  return (
    <>
      <CustomerChartsDrawer
        customer={customer}
        open={profile.chartsOpen}
        onOpenChange={profile.setChartsOpen}
        year={profile.chartYear}
        onPreviousYear={() => profile.setChartYear((prev) => prev - 1)}
        onNextYear={() => profile.setChartYear((prev) => prev + 1)}
        monthlyTransactions={profile.monthlyTransactions}
        monthlyPayments={profile.monthlyPayments}
        isFetchingMonthlyTransactions={profile.isFetchingMonthlyTransactions}
        isFetchingMonthlyPayments={profile.isFetchingMonthlyPayments}
      />
      <Button asChild>
        <Link to={`/customers/edit/${customer.id}`}>Edit</Link>
      </Button>
    </>
  );
}
