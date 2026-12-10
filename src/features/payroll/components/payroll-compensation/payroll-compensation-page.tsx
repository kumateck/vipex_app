import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ListPage } from '@/shared/layout';
import { CompensationAssignmentsTable } from './compensation-assignments-table';
import { DeductionTypesTable, EarningTypesTable } from './compensation-type-tables';
import { DeductionTypeDialog } from './deduction-type-dialog';
import { EarningTypeDialog } from './earning-type-dialog';
import { EmployeeCompensationDialog } from './employee-compensation-dialog';

/** Earning and deduction types, and each employee's current compensation. */
export function PayrollCompensationPage() {
  const [earningOpen, setEarningOpen] = useState(false);
  const [deductionOpen, setDeductionOpen] = useState(false);
  const [compensationOpen, setCompensationOpen] = useState(false);
  return (
    <ListPage
      title="Payroll compensation"
      description="Earning and deduction types, and the base pay and items assigned to each employee."
    >
      <Tabs defaultValue="earnings" className="space-y-layout">
        <TabsList>
          <TabsTrigger value="earnings">Earning types</TabsTrigger>
          <TabsTrigger value="deductions">Deduction types</TabsTrigger>
          <TabsTrigger value="employee">Employee compensation</TabsTrigger>
        </TabsList>
        <TabsContent value="earnings">
          <EarningTypesTable onAdd={() => setEarningOpen(true)} />
        </TabsContent>
        <TabsContent value="deductions">
          <DeductionTypesTable onAdd={() => setDeductionOpen(true)} />
        </TabsContent>
        <TabsContent value="employee">
          <CompensationAssignmentsTable onAssign={() => setCompensationOpen(true)} />
        </TabsContent>
      </Tabs>
      <EarningTypeDialog open={earningOpen} onOpenChange={setEarningOpen} />
      <DeductionTypeDialog open={deductionOpen} onOpenChange={setDeductionOpen} />
      <EmployeeCompensationDialog open={compensationOpen} onOpenChange={setCompensationOpen} />
    </ListPage>
  );
}
