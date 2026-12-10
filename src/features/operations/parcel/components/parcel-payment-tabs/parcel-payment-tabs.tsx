import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Props = {
  /** undefined = All, true = Paid (sender paid or credit), false = To Be Paid. */
  senderPaid: boolean | undefined;
  onChange: (senderPaid: boolean | undefined) => void;
  children: ReactNode;
};

type PaymentTab = 'all' | 'paid' | 'to-be-paid';

const toTab = (senderPaid: boolean | undefined): PaymentTab =>
  senderPaid === undefined ? 'all' : senderPaid ? 'paid' : 'to-be-paid';

const fromTab = (tab: string): boolean | undefined => (tab === 'all' ? undefined : tab === 'paid');

/** All / Paid / To Be Paid tabs above a parcel list. All is the default. */
export function ParcelPaymentTabs({ senderPaid, onChange, children }: Props) {
  const tab = toTab(senderPaid);

  return (
    <Tabs value={tab} onValueChange={(value) => onChange(fromTab(value))}>
      <TabsList aria-label="Parcel payment groups">
        <TabsTrigger value="all">All</TabsTrigger>
        <TabsTrigger value="paid">Paid</TabsTrigger>
        <TabsTrigger value="to-be-paid">To Be Paid</TabsTrigger>
      </TabsList>
      <TabsContent key={tab} value={tab}>
        {children}
      </TabsContent>
    </Tabs>
  );
}
