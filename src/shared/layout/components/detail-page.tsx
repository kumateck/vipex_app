import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageError } from './page-error';
import { PageHeader, type PageHeaderProps } from './page-header';
import { PageShell } from './page-shell';
import { SummaryStrip, type SummaryItem } from './summary-strip';

export interface DetailTab {
  value: string;
  label: string;
  content: ReactNode;
}

export interface DetailPageProps extends PageHeaderProps {
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  summary?: readonly SummaryItem[];
  /** Sections of the record. With one tab or none, the content is shown without a tab bar. */
  tabs?: readonly DetailTab[];
  defaultTab?: string;
  children?: ReactNode;
}

/** Detail page: back link, title with status and actions, key figures, then tabs. */
export function DetailPage({
  loading = false,
  error,
  onRetry,
  summary,
  tabs,
  defaultTab,
  children,
  ...header
}: DetailPageProps) {
  let body: ReactNode;
  if (error) body = <PageError error={error} onRetry={onRetry} />;
  else if (loading) {
    body = (
      <div aria-busy="true" className="space-y-layout">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  } else if (tabs && tabs.length > 1) {
    body = (
      <Tabs defaultValue={defaultTab ?? tabs[0]!.value}>
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="space-y-layout pt-2">
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    );
  } else body = tabs?.[0]?.content ?? children;

  return (
    <PageShell width="wide">
      <PageHeader {...header} />
      {!error && !loading && summary ? <SummaryStrip items={summary} /> : null}
      {body}
    </PageShell>
  );
}
