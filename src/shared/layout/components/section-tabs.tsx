import { memo, useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface SectionTab {
  value: string;
  label: string;
  /** Shown as a badge when above zero, so work waiting on another tab is not missed. */
  count?: number;
  content: ReactNode;
}

/**
 * Tabs for a page with more than one table or section. Use instead of stacking tables one
 * above the other: one section shows at a time and the tab bar says what else is there.
 */
export const SectionTabs = memo(function SectionTabs({
  tabs,
  label,
  defaultValue,
}: {
  tabs: SectionTab[];
  /** Accessible name for the tab list, for example "Dispatch board sections". */
  label: string;
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? tabs[0]?.value ?? '');
  return (
    <Tabs value={value} onValueChange={setValue} className="gap-4">
      <TabsList aria-label={label} className="max-w-full justify-start overflow-x-auto">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
            {tab.count ? (
              <Badge variant="secondary" className="ml-1.5 tabular-nums">
                {tab.count}
              </Badge>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value} className="min-w-0">
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
});
