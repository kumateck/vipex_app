import { memo } from 'react';
import { WorkplaceDirectoryHeader } from '@/features/communication/components/communication-sidebar';
import type { CommunicationTab } from '../../types';

type CommunicationPanelHeaderProps = {
  title: string;
  tab: CommunicationTab;
  onTabChange: (tab: CommunicationTab) => void;
};

/** Heading above the internal-communication panel: the Workplace directory header. */
export const CommunicationPanelHeader = memo(function CommunicationPanelHeader({
  tab,
  onTabChange,
}: CommunicationPanelHeaderProps) {
  return <WorkplaceDirectoryHeader tab={tab} onTabChange={onTabChange} />;
});
