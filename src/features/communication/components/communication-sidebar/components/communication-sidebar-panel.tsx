import { useState } from 'react';
import { CommunicationGroupList } from './communication-group-list';
import { CommunicationRequestChatDialog } from './communication-request-chat-dialog';
import { CommunicationRequestsPanel } from './communication-requests-panel';
import { CommunicationContactListPanel } from './communication-contact-list-panel';
import { useCommunicationSidebar } from '../hooks/use-communication-sidebar';
import type { WorkplaceTab } from '../types/communication-sidebar.types';

type CommunicationSidebarPanelProps = {
  activeTab: WorkplaceTab;
};

export function CommunicationSidebarPanel({ activeTab }: CommunicationSidebarPanelProps) {
  if (activeTab === 'groups') return <CommunicationGroupList />;
  return <CommunicationSidebarContent activeTab={activeTab} />;
}

function CommunicationSidebarContent({
  activeTab,
}: {
  activeTab: Exclude<WorkplaceTab, 'groups'>;
}) {
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [defaultRequestTargetId, setDefaultRequestTargetId] = useState<string | null>(null);
  const {
    chatContacts,
    colleagueContacts,
    requestTargets,
    incomingRequests,
    outgoingRequests,
    isLoadingUsers,
    isLoadingRequestTargets,
    isLoadingIncomingRequests,
    isLoadingOutgoingRequests,
    startingUserId,
    isCreatingRequest,
    isApprovingRequest,
    isDecliningRequest,
    startDirectChat,
    requestDirectChat,
    approveChatRequest,
    declineChatRequest,
  } = useCommunicationSidebar();

  const openRequestDialog = (targetUserId?: string) => {
    setDefaultRequestTargetId(targetUserId ?? null);
    setIsRequestDialogOpen(true);
  };

  if (activeTab === 'requests') {
    return (
      <div className="flex h-full min-w-0 flex-col p-2 px-1">
        <CommunicationRequestsPanel
          incomingRequests={incomingRequests}
          outgoingRequests={outgoingRequests}
          isLoadingIncomingRequests={isLoadingIncomingRequests}
          isLoadingOutgoingRequests={isLoadingOutgoingRequests}
          isApprovingRequest={isApprovingRequest}
          isDecliningRequest={isDecliningRequest}
          onApproveRequest={approveChatRequest}
          onDeclineRequest={declineChatRequest}
        />
      </div>
    );
  }

  return (
    <div className="flex h-full min-w-0 flex-col p-2 px-1">
      <CommunicationContactListPanel
        mode={activeTab}
        contacts={activeTab === 'chats' ? chatContacts : colleagueContacts}
        isLoadingUsers={isLoadingUsers}
        startingUserId={startingUserId}
        onOpenRequestDialog={openRequestDialog}
        onContactSelect={async (contact) => {
          if (activeTab === 'colleagues' && contact.requiresRequest) {
            openRequestDialog(contact.id);
            return;
          }
          await startDirectChat({ id: contact.id, fullname: contact.fullname });
        }}
      />
      <CommunicationRequestChatDialog
        open={isRequestDialogOpen}
        onOpenChange={setIsRequestDialogOpen}
        targets={requestTargets}
        isLoadingTargets={isLoadingRequestTargets}
        isSubmitting={isCreatingRequest}
        defaultTargetUserId={defaultRequestTargetId}
        onSubmit={async ({ targetUserId, reasonNote }) => {
          await requestDirectChat({ targetUserId, reasonNote });
          setIsRequestDialogOpen(false);
        }}
      />
    </div>
  );
}
