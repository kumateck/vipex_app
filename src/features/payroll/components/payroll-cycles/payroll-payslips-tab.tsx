import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { ClientDataTable } from '@/shared/datatable';
import type { Payslip, PayrollCycle } from '../../api/payroll.api';
import { usePayrollPayslips } from '../../hooks/use-payroll-payslips';
import { PAYSLIP_COLUMNS } from './payslip-columns';

const getRowId = (row: Payslip) => row.id;

export function PayrollPayslipsTab({
  cycles,
  selectedCycleId,
  onSelectCycle,
}: {
  cycles: PayrollCycle[];
  selectedCycleId: string;
  onSelectCycle: (id: string) => void;
}) {
  const state = usePayrollPayslips(cycles, selectedCycleId);
  return (
    <ClientDataTable
      label="Payslips"
      tableId="payroll-payslips"
      columns={PAYSLIP_COLUMNS}
      getRowId={getRowId}
      rows={state.payslips}
      loading={state.loading}
      refreshing={state.refreshing}
      error={state.error}
      onRetry={state.refetch}
      emptyTitle={selectedCycleId ? 'No payslips yet' : 'No cycle selected'}
      emptyDescription={
        selectedCycleId
          ? 'No payslips generated for this cycle yet.'
          : 'Select a cycle to view generated payslips.'
      }
      toolbar={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedCycleId} onValueChange={onSelectCycle}>
            <SelectTrigger className="w-64" aria-label="Payroll cycle">
              <SelectValue placeholder="Select payroll cycle" />
            </SelectTrigger>
            <SelectContent>
              {cycles.map((cycle) => (
                <SelectItem key={cycle.id} value={cycle.id}>
                  {cycle.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" disabled={!state.canExport} onClick={state.exportBankCsv}>
            Export bank CSV
          </Button>
        </div>
      }
    />
  );
}
