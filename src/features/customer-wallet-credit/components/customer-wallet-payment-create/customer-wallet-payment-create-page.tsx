import { CustomerDebtSettlement } from '@/features/customers/credit-settlement';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FormActionBar, FormSection, PageHeader, PageShell } from '@/shared/layout';
import { useWalletPaymentCustomer } from '../../hooks';

export function CustomerWalletPaymentCreatePage() {
  const { customerId, setCustomerId, customerSearch, setCustomerSearch, customers, cancel } =
    useWalletPaymentCustomer();
  return (
    <PageShell width="form" className="pb-0">
      <PageHeader
        title="Record Wallet/Credit Payment"
        description="Find the customer, then settle their outstanding credit items."
        back={{ to: '/customer-wallet-credit/accounts', label: 'Wallet accounts' }}
      />
      <FormSection title="Customer">
        <Field>
          <FieldLabel>Find customer</FieldLabel>
          <Input
            placeholder="Search by name, phone, email"
            value={customerSearch}
            onChange={(event) => setCustomerSearch(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>Customer</FieldLabel>
          <Select value={customerId} onValueChange={setCustomerId}>
            <SelectTrigger>
              <SelectValue placeholder="Select customer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">Select customer</SelectItem>
              {customers.map((customer) => (
                <SelectItem key={customer.customerId} value={customer.customerId}>
                  {customer.fullname}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FormSection>

      {customerId !== '__none__' ? (
        <CustomerDebtSettlement key={customerId} customerId={customerId} channel="finance" />
      ) : null}

      <FormActionBar note="The payment is recorded from the settlement panel above.">
        <Button variant="outline" onClick={cancel}>
          Cancel
        </Button>
      </FormActionBar>
    </PageShell>
  );
}
