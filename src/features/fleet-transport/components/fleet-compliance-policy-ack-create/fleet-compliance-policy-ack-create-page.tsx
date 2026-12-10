import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import {
  useAcknowledgeFleetPolicyMutation,
  useListFleetDriverOptionsQuery,
} from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetCompliancePolicyAckCreatePage() {
  const navigate = useNavigate();
  const { data: drivers = [] } = useListFleetDriverOptionsQuery();
  const [ackPolicy, { isLoading: saving }] = useAcknowledgeFleetPolicyMutation();

  const [employeeId, setEmployeeId] = useState('');
  const [policyCode, setPolicyCode] = useState('fleet.safety');
  const [policyVersion, setPolicyVersion] = useState('v1');
  const [status, setStatus] = useState('0');
  const [note, setNote] = useState('');

  const onCreate = async () => {
    if (!employeeId) {
      toast.error('Employee is required');
      return;
    }
    try {
      await ackPolicy({
        employeeId,
        policyCode: policyCode.trim(),
        policyVersion: policyVersion.trim(),
        status: Number(status),
        note: note.trim() || null,
      }).unwrap();
      toast.success('Policy acknowledgment saved');
      navigate('/fleet-transport/compliance/ops');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to save acknowledgment');
    }
  };

  return (
    <FleetFormShell
      title="Create Policy Acknowledgment"
      back={{ to: '/fleet-transport/compliance/ops', label: 'Back' }}
      submitLabel="Save acknowledgment"
      saving={saving}
      onSubmit={onCreate}
      columns={3}
    >
      <Select value={employeeId} onValueChange={setEmployeeId}>
        <SelectTrigger>
          <SelectValue placeholder="Employee" />
        </SelectTrigger>
        <SelectContent>
          {drivers.map((driver) => (
            <SelectItem key={driver.id} value={driver.id}>
              {driver.employeeNumber} - {driver.displayName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        value={policyCode}
        onChange={(event) => setPolicyCode(event.target.value)}
        placeholder="Policy code"
      />
      <Input
        value={policyVersion}
        onChange={(event) => setPolicyVersion(event.target.value)}
        placeholder="Version"
      />
      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger>
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="0">Acknowledged</SelectItem>
          <SelectItem value="1">Revoked</SelectItem>
        </SelectContent>
      </Select>
      <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note" />
    </FleetFormShell>
  );
}
