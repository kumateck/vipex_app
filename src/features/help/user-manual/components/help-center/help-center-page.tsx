import { PageHeader, PageShell } from '@/shared/layout';
import { useHelpCenter } from '../../hooks/use-help-center';
import { HelpAssistantPanel } from './help-assistant-panel';
import { HelpGuideDetail } from './help-guide-detail';

/** Help Center: ask the assistant or pick a guide, then read it. */
export function HelpCenterPage() {
  const help = useHelpCenter();

  return (
    <PageShell width="wide">
      <PageHeader
        title="Help Center"
        description="Ask a question or open a step-by-step guide for any module."
      />
      <HelpAssistantPanel onSelectGuide={help.selectGuide} />
      <HelpGuideDetail guide={help.selectedGuide} onSelectGuide={help.selectGuide} />
    </PageShell>
  );
}
