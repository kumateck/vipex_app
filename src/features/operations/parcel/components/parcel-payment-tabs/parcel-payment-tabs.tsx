import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Props = {
  senderPaid: boolean;
  onChange: (senderPaid: boolean) => void;
  children: ReactNode;
};

export function ParcelPaymentTabs({ senderPaid, onChange, children }: Props) {
  const tab = senderPaid ? 'paid' : 'to-be-paid';

  return (
    <Tabs value={tab} onValueChange={(value) => onChange(value === 'paid')}>
      <TabsList aria-label="Parcel payment groups">
        <TabsTrigger value="paid">Paid</TabsTrigger>
        <TabsTrigger value="to-be-paid">To Be Paid</TabsTrigger>
      </TabsList>
      <TabsContent key={tab} value={tab}>
        {children}
      </TabsContent>
    </Tabs>
  );
}
