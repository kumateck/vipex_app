import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import {
  useCreateFleetDriverComplianceRecordMutation,
  useListFleetDriverOptionsQuery,
} from '../../api/fleet-transport.api';
import { FleetFormShell } from '../fleet-shared';

export function FleetDriverTrainingRecordCreatePage() {
  const navigate = useNavigate();
  const [employeeId, setEmployeeId] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issuer, setIssuer] = useState('');
  const [issuedAt, setIssuedAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [note, setNote] = useState('');
  const { data: drivers = [] } = useListFleetDriverOptionsQuery();
  const [createRecord, { isLoading }] = useCreateFleetDriverComplianceRecordMutation();

  const onSubmit = async () => {
    if (!employeeId) {
      toast.error('Select a driver');
      return;
    }
    try {
      await createRecord({
        employeeId,
        complianceType: 1,
        documentNumber: documentNumber.trim() || null,
        issuer: issuer.trim() || null,
        issuedAt: issuedAt ? new Date(issuedAt).toISOString() : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        note: note.trim() || null,
      }).unwrap();
      toast.success('Training record created');
      navigate('/fleet-transport/drivers/training');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to create training record');
    }
  };

  return (
    <FleetFormShell
      title="Add Driver Training Record"
      back={{ to: '/fleet-transport/drivers/training', label: 'Back to training records' }}
      submitLabel="Create training record"
      saving={isLoading}
      onSubmit={onSubmit}
      columns={1}
    >
      <Select value={employeeId} onValueChange={setEmployeeId}>
        <SelectTrigger>
          <SelectValue placeholder="Select driver" />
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
        value={documentNumber}
        onChange={(event) => setDocumentNumber(event.target.value)}
        placeholder="Document number"
      />
      <Input
        value={issuer}
        onChange={(event) => setIssuer(event.target.value)}
        placeholder="Issuer"
      />
      <DateTimePicker
        value={issuedAt ? new Date(issuedAt) : undefined}
        onChange={(value) => setIssuedAt(value ? value.toISOString() : '')}
        placeholder="Issued at"
      />
      <DateTimePicker
        value={expiresAt ? new Date(expiresAt) : undefined}
        onChange={(value) => setExpiresAt(value ? value.toISOString() : '')}
        placeholder="Expires at"
      />
      <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note" />
    </FleetFormShell>
  );
}
