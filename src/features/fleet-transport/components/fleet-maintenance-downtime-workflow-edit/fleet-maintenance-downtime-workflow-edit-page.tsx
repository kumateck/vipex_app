import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  useListFleetDowntimeRcaWorkflowsQuery,
  useUpdateFleetDowntimeRcaWorkflowMutation,
} from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetMaintenanceDowntimeWorkflowEditPage() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const id = params.id ?? '';

  const { data: rows = [] } = useListFleetDowntimeRcaWorkflowsQuery();
  const item = rows.find((row) => row.id === id);

  const [reasonCategory, setReasonCategory] = useState('');
  const [lifecycleStatus, setLifecycleStatus] = useState('0');
  const [rootCause, setRootCause] = useState('');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [escalationLevel, setEscalationLevel] = useState('0');

  useEffect(() => {
    if (!item) return;
    setReasonCategory(item.workflow.reasonCategory ?? '');
    setLifecycleStatus(String(item.workflow.lifecycleStatus));
    setRootCause(item.workflow.rootCause ?? '');
    setCorrectiveAction(item.workflow.correctiveAction ?? '');
    setEscalationLevel(String(item.workflow.escalationLevel));
  }, [item]);

  const [updateWorkflow, { isLoading }] = useUpdateFleetDowntimeRcaWorkflowMutation();

  const onSubmit = async () => {
    if (!id) {
      toast.error('Downtime id is required');
      return;
    }
    try {
      await updateWorkflow({
        id,
        body: {
          reasonCategory: reasonCategory.trim() || null,
          lifecycleStatus: lifecycleStatus.trim() ? Number(lifecycleStatus) : null,
          rootCause: rootCause.trim() || null,
          correctiveAction: correctiveAction.trim() || null,
          escalationLevel: escalationLevel.trim() ? Number(escalationLevel) : null,
        },
      }).unwrap();
      toast.success('Downtime workflow updated');
      navigate('/fleet-transport/maintenance/downtime/workflows');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to update downtime workflow');
    }
  };

  return (
    <FleetFormShell
      title="Edit Downtime RCA Workflow"
      back={{ to: '/fleet-transport/maintenance/downtime/workflows', label: 'Back' }}
      submitLabel="Save workflow"
      saving={isLoading}
      onSubmit={onSubmit}
      submitDisabled={!item}
      columns={1}
    >
      {item ? (
        <>
          <Input value={item.reason} disabled />
          <Input value={item.vehiclePlateNumber ?? item.vehicleId} disabled />
          <Input
            value={reasonCategory}
            onChange={(event) => setReasonCategory(event.target.value)}
            placeholder="Reason category"
          />
          <Input
            type="number"
            min={0}
            max={5}
            value={lifecycleStatus}
            onChange={(event) => setLifecycleStatus(event.target.value)}
            placeholder="Lifecycle status"
          />
          <Textarea
            value={rootCause}
            onChange={(event) => setRootCause(event.target.value)}
            placeholder="Root cause"
          />
          <Textarea
            value={correctiveAction}
            onChange={(event) => setCorrectiveAction(event.target.value)}
            placeholder="Corrective action"
          />
          <Input
            type="number"
            min={0}
            max={10}
            value={escalationLevel}
            onChange={(event) => setEscalationLevel(event.target.value)}
            placeholder="Escalation level"
          />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Downtime event not found.</p>
      )}
    </FleetFormShell>
  );
}
