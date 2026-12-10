import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PageHeader, PageShell } from '@/shared/layout';
import { useCallWorkspaceStore } from '../../call-workspace';

/**
 * `/communication/calls/:id`: opens that call in the call workspace (the stage that floats over
 * every page). "Open call" brings it back if it was closed.
 */
export function CommunicationCallRoomPage() {
  const { id } = useParams<{ id: string }>();
  const open = useCallWorkspaceStore((state) => state.open);

  useEffect(() => {
    if (id) open({ callId: id });
  }, [id, open]);

  return (
    <PageShell width="form">
      <PageHeader
        title="Call workspace"
        description="The call opens over this page. Minimize it to keep working while you talk."
        back={{ to: '/communication/calls', label: 'Call history' }}
        actions={id ? <Button onClick={() => open({ callId: id })}>Open call</Button> : null}
      />
    </PageShell>
  );
}
