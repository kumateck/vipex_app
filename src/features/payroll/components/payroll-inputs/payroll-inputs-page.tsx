import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ListPage } from '@/shared/layout';
import { useListPayrollCyclesQuery } from '../../api/payroll.api';
import { AddManualAdjustmentDialog } from './add-manual-adjustment-dialog';
import { AddOvertimeDialog } from './add-overtime-dialog';
import { ManualAdjustmentsCard } from './manual-adjustments-card';
import { OvertimeEntriesCard } from './overtime-entries-card';

/** Variable payroll inputs (overtime and one-off adjustments) for one payroll cycle. */
export function PayrollInputsPage() {
  const [searchParams] = useSearchParams();
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [overtimeOpen, setOvertimeOpen] = useState(false);
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const activeCycleId = selectedCycleId || (searchParams.get('cycleId') ?? '');
  const { data: cyclesData, isLoading } = useListPayrollCyclesQuery({ pageSize: 100 });
  const cycles = useMemo(() => cyclesData?.data ?? [], [cyclesData?.data]);
  const selectedCycle = useMemo(
    () => cycles.find((cycle) => cycle.id === activeCycleId) ?? null,
    [activeCycleId, cycles],
  );

  return (
    <ListPage
      title="Payroll inputs"
      description="Overtime and one-off earnings or deductions for a payroll cycle, approved by each employee's supervisor."
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="payroll-input-cycle">Payroll cycle</Label>
          <Select value={activeCycleId} onValueChange={setSelectedCycleId}>
            <SelectTrigger id="payroll-input-cycle" className="w-72">
              <SelectValue placeholder="Select payroll cycle" />
            </SelectTrigger>
            <SelectContent isLoading={isLoading}>
              {cycles.map((cycle) => (
                <SelectItem key={cycle.id} value={cycle.id}>
                  {cycle.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-muted-foreground pb-2 text-sm">
          {selectedCycle
            ? `${selectedCycle.periodStart?.slice(0, 10)} to ${selectedCycle.periodEnd?.slice(0, 10)}`
            : 'Choose a cycle to manage variable payroll inputs'}
        </p>
      </div>
      <Tabs defaultValue="overtime" className="space-y-layout">
        <TabsList>
          <TabsTrigger value="overtime">Overtime</TabsTrigger>
          <TabsTrigger value="adjustments">Manual adjustments</TabsTrigger>
        </TabsList>
        <TabsContent value="overtime">
          <OvertimeEntriesCard payrollCycleId={activeCycleId} onAdd={() => setOvertimeOpen(true)} />
        </TabsContent>
        <TabsContent value="adjustments">
          <ManualAdjustmentsCard
            payrollCycleId={activeCycleId}
            onAdd={() => setAdjustmentOpen(true)}
          />
        </TabsContent>
      </Tabs>
      <AddOvertimeDialog
        open={overtimeOpen}
        onOpenChange={setOvertimeOpen}
        payrollCycleId={activeCycleId}
      />
      <AddManualAdjustmentDialog
        open={adjustmentOpen}
        onOpenChange={setAdjustmentOpen}
        payrollCycleId={activeCycleId}
      />
    </ListPage>
  );
}
