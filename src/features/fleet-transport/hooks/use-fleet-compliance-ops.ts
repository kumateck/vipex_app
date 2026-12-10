import { useState } from 'react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ALL } from '@/shared/layout';
import {
  useGetFleetOpsQueueQuery,
  useListFleetComplianceIncidentsQuery,
  useListFleetPolicyAcknowledgmentsQuery,
  useRunFleetAutomationOrchestrationJobMutation,
  useRunFleetComplianceEscalationJobMutation,
  useRunFleetPolicyReackReminderJobMutation,
  useTransitionFleetComplianceIncidentCaseMutation,
} from '../api/fleet-transport.api';

const fail = (error: unknown, fallback: string) =>
  toast.error(getErrorMessage(error, '') || fallback);

/** Compliance operations: ops queue, incidents (resolve/reopen), acknowledgments and job hooks. */
export function useFleetComplianceOps() {
  const [reackDays, setReackDays] = useState('365');
  const [escalateDays, setEscalateDays] = useState('3');
  const [dueWithinDays, setDueWithinDays] = useState('0');
  const [caseStatus, setCaseStatus] = useState<string>(ALL);

  const incidents = useListFleetComplianceIncidentsQuery({
    pageSize: 50,
    filters: { caseStatus: caseStatus === ALL ? undefined : (caseStatus as 'open' | 'resolved') },
  });
  const acks = useListFleetPolicyAcknowledgmentsQuery({ pageSize: 50 });
  const opsQueue = useGetFleetOpsQueueQuery({
    horizonDays: 30,
    incidentLimit: 20,
    workOrderLimit: 20,
    downtimeLimit: 20,
    lowStockLimit: 20,
    policyReackAfterDays: Number(reackDays) || 365,
  });
  const [transition, transitionState] = useTransitionFleetComplianceIncidentCaseMutation();
  const [runReackJob, reackState] = useRunFleetPolicyReackReminderJobMutation();
  const [runEscalationJob, escalationState] = useRunFleetComplianceEscalationJobMutation();
  const [runAutomation, automationState] = useRunFleetAutomationOrchestrationJobMutation();
  const escalateAfter = Number(escalateDays) || 3;

  const resolveIncident = async (id: string) => {
    try {
      await transition({
        id,
        action: 'resolve',
        resolvedAt: new Date().toISOString(),
        actionTaken: 'Resolved by compliance operations',
      }).unwrap();
      toast.success('Incident marked as resolved');
      await incidents.refetch();
    } catch (error) {
      fail(error, 'Failed to resolve incident');
    }
  };

  const reopenIncident = async (id: string) => {
    try {
      await transition({ id, action: 'reopen' }).unwrap();
      toast.success('Incident reopened');
      await incidents.refetch();
    } catch (error) {
      fail(error, 'Failed to reopen incident');
    }
  };

  const runReack = async () => {
    try {
      const result = await runReackJob({ remindAfterDays: Number(reackDays) || 365 }).unwrap();
      toast.success(
        `Re-ack reminder done. Candidates ${result.candidates}, recipients ${result.recipients}, email sent ${result.emailSent}.`,
      );
    } catch (error) {
      fail(error, 'Failed to run re-ack reminder');
    }
  };

  const runEscalation = async () => {
    try {
      const result = await runEscalationJob({ incidentEscalateAfterDays: escalateAfter }).unwrap();
      toast.success(
        `Escalation run complete. Incident escalations ${result.incidentEscalations}, compliance escalations ${result.complianceEscalations}.`,
      );
      await opsQueue.refetch();
    } catch (error) {
      fail(error, 'Failed to run escalation workflow');
    }
  };

  const runFullAutomation = async () => {
    try {
      const result = await runAutomation({
        dueWithinDays: Number(dueWithinDays) || 0,
        incidentEscalateAfterDays: escalateAfter,
      }).unwrap();
      toast.success(
        `Automation done. Vehicle updates ${result.lifecycle.updatedVehicleIds.length}, work orders ${result.maintenance.autoWorkOrdersCreated}, procurement demands ${result.maintenance.procurementDemandsCreated}.`,
      );
      await Promise.all([incidents.refetch(), opsQueue.refetch()]);
    } catch (error) {
      fail(error, 'Failed to run full automation');
    }
  };

  return {
    settings: {
      reackDays,
      setReackDays,
      escalateDays,
      setEscalateDays,
      dueWithinDays,
      setDueWithinDays,
    },
    caseStatus,
    setCaseStatus,
    incidents,
    acks,
    opsQueue,
    resolveIncident,
    reopenIncident,
    updatingIncident: transitionState.isLoading,
    runReack,
    runningReack: reackState.isLoading,
    runEscalation,
    runningEscalation: escalationState.isLoading,
    runFullAutomation,
    runningAutomation: automationState.isLoading,
  };
}

export type FleetComplianceOpsState = ReturnType<typeof useFleetComplianceOps>;
