import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { CallContactState } from '@/shared/shipments/call-center-attempt';

/** Splits the assigned calls by whether any call result has been saved. */
export function CallContactTabs({
  value,
  onChange,
  disabled,
}: {
  value: CallContactState;
  onChange: (value: CallContactState) => void;
  disabled: boolean;
}) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as CallContactState)}>
      <TabsList aria-label="Call lists">
        <TabsTrigger value="uncontacted" disabled={disabled}>
          Uncontacted
        </TabsTrigger>
        <TabsTrigger value="contacted" disabled={disabled}>
          Contacted
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
