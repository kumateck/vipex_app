import { PermissionKeys } from '@/shared/permissions/constants';
import {
  CustomerCreditSourceType,
  CustomerCreditTransactionType,
  CustomerType,
} from '@/db/schemas/enums';
import { formatDateTime } from '../utils/report-format';
import { defineCatalogReport } from './catalog.types';
import type { CatalogColumn } from './catalog-table';
import {
  countWhere,
  groupRows,
  label,
  money,
  section,
  sum,
  text,
  whole,
  yesNo,
} from './catalog-table';
import {
  CUSTOMER_TYPE_LABELS,
  PAYER_LABELS,
  PAYMENT_COMPONENT_LABELS,
  PAYMENT_METHOD_LABELS,
} from './payment-labels';

const TRANSACTION_LABELS: Record<number, string> = {
  [CustomerCreditTransactionType.CHARGE]: 'Charge',
  [CustomerCreditTransactionType.PAYMENT]: 'Payment',
  [CustomerCreditTransactionType.ADJUSTMENT]: 'Adjustment',
};
const SOURCE_LABELS: Record<number, string> = {
  [CustomerCreditSourceType.PARCEL]: 'Parcel',
  [CustomerCreditSourceType.DELIVERY]: 'Delivery',
  [CustomerCreditSourceType.MANUAL]: 'Manual',
};

/** A customer (server: `areas/customers.ts`); extra fields depend on the report. */
interface CustomerRow {
  name: string;
  telephone: string | null;
  email: string | null;
  customerType: number;
  creditEligible: boolean;
  creditLimitPsw: number;
  paymentTermsDays: number | null;
  createdAt: string | null;
}
interface CreditTransactionRow {
  createdAt: string | null;
  customerName: string;
  telephone: string | null;
  transactionType: number;
  sourceType: number;
  signedAmountPsw: number;
  notes: string | null;
  createdByName: string | null;
  trackingCode: string | null;
}
interface PaymentRow {
  receivedAt: string | null;
  receiptNo: string | null;
  customerName: string;
  telephone: string | null;
  payer: number;
  method: number;
  component: number;
  amountPsw: number;
  branchName: string | null;
  cashierName: string | null;
  trackingCode: string | null;
}

type Col = CatalogColumn<CustomerRow>;
const at = (value: string | null | undefined) => formatDateTime(value ?? null);
const CUSTOMER: Col[] = [
  ['Customer', (r) => r.name],
  ['Phone', (r) => text(r.telephone)],
  ['Type', (r) => label(CUSTOMER_TYPE_LABELS, r.customerType)],
];
const CUSTOMER_GROUP = { header: 'Customer', fields: ['Customer', 'Phone', 'Type'] };
const DATES = { kind: 'dateRange' } as const;
const CUSTOMER_FILTER = { kind: 'customer', required: false } as const;

export const CUSTOMERS_CATALOG = [
  defineCatalogReport<CustomerRow>({
    key: 'customers-master-list',
    label: 'Customer Master List',
    description: 'Every customer with contact, type and credit terms.',
    permission: PermissionKeys.CanViewReportCustomersMasterList,
    filters: [],
    build: (rows) => ({
      summary: [
        { label: 'Customers', value: whole(rows.length) },
        { label: 'Credit customers', value: whole(countWhere(rows, (r) => r.creditEligible)) },
        {
          label: 'Business',
          value: whole(countWhere(rows, (r) => r.customerType === CustomerType.BUSINESS)),
        },
      ],
      sections: [
        section(
          'Customers',
          rows,
          [
            ...CUSTOMER,
            ['Email', (r) => text(r.email)],
            ['Credit', (r) => yesNo(r.creditEligible)],
            ['Credit Limit', (r) => (r.creditEligible ? money(r.creditLimitPsw) : '-')],
            [
              'Terms (days)',
              (r) => (r.paymentTermsDays === null ? '-' : whole(r.paymentTermsDays)),
            ],
            ['Created', (r) => at(r.createdAt)],
          ],
          [
            CUSTOMER_GROUP,
            { header: 'Credit', fields: ['Credit', 'Credit Limit', 'Terms (days)'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No customers are recorded.',
  }),
  defineCatalogReport<CreditTransactionRow>({
    key: 'customers-transactions',
    label: 'Customer Transactions',
    description: 'Credit ledger entries (charges, payments and adjustments) in the range.',
    permission: PermissionKeys.CanViewReportCustomersTransactions,
    filters: [CUSTOMER_FILTER, DATES],
    build: (rows) => {
      const byType = (type: number) =>
        sum(
          rows.filter((r) => r.transactionType === type),
          (r) => r.signedAmountPsw,
        );
      return {
        summary: [
          { label: 'Entries', value: whole(rows.length) },
          { label: 'Charges', value: money(byType(CustomerCreditTransactionType.CHARGE)) },
          { label: 'Payments', value: money(byType(CustomerCreditTransactionType.PAYMENT)) },
          { label: 'Adjustments', value: money(byType(CustomerCreditTransactionType.ADJUSTMENT)) },
          { label: 'Net change', value: money(sum(rows, (r) => r.signedAmountPsw)) },
        ],
        sections: [
          section(
            'Ledger',
            rows,
            [
              ['Date', (r) => at(r.createdAt)],
              ['Customer', (r) => r.customerName],
              ['Phone', (r) => text(r.telephone)],
              ['Type', (r) => label(TRANSACTION_LABELS, r.transactionType)],
              ['Source', (r) => label(SOURCE_LABELS, r.sourceType)],
              ['Parcel', (r) => text(r.trackingCode)],
              ['Amount', (r) => money(r.signedAmountPsw)],
              ['By', (r) => text(r.createdByName)],
              ['Notes', (r) => text(r.notes)],
            ],
            [
              { header: 'Customer', fields: ['Customer', 'Phone'] },
              { header: 'Entry', fields: ['Type', 'Source', 'Parcel'] },
            ],
          ),
        ],
      };
    },
    emptyMessage: 'No credit ledger entries in the selected range.',
  }),
  defineCatalogReport<PaymentRow>({
    key: 'customers-payments',
    label: 'Customer Payments',
    description: 'Payments received in the range, by the sender or receiver who paid.',
    permission: PermissionKeys.CanViewReportCustomersPayments,
    filters: [CUSTOMER_FILTER, { kind: 'branch' }, DATES],
    build: (rows) => ({
      summary: [
        { label: 'Payments', value: whole(rows.length) },
        { label: 'Customers', value: whole(groupRows(rows, (r) => r.customerName).length) },
        { label: 'Amount', value: money(sum(rows, (r) => r.amountPsw)) },
      ],
      sections: [
        section(
          'Payments',
          rows,
          [
            ['Received', (r) => at(r.receivedAt)],
            ['Receipt #', (r) => text(r.receiptNo)],
            ['Customer', (r) => r.customerName],
            ['Phone', (r) => text(r.telephone)],
            ['Paid As', (r) => label(PAYER_LABELS, r.payer)],
            ['Parcel', (r) => text(r.trackingCode)],
            ['For', (r) => label(PAYMENT_COMPONENT_LABELS, r.component)],
            ['Method', (r) => label(PAYMENT_METHOD_LABELS, r.method)],
            ['Amount', (r) => money(r.amountPsw)],
            ['Branch', (r) => text(r.branchName)],
            ['Cashier', (r) => text(r.cashierName)],
          ],
          [
            { header: 'Receipt', fields: ['Receipt #', 'Received'] },
            { header: 'Customer', fields: ['Customer', 'Phone', 'Paid As'] },
            { header: 'Payment', fields: ['Parcel', 'For', 'Method'] },
            { header: 'Where', fields: ['Branch', 'Cashier'] },
          ],
        ),
      ],
    }),
    emptyMessage: 'No payments were received in the selected range.',
  }),
];
