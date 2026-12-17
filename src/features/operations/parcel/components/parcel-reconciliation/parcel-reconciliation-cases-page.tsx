import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ListPage } from '@/shared/layout';
import { useSearchParams } from 'react-router-dom';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore } from '@/stores/auth-store';
import type { ParcelReconciliationCaseRow } from '../../api/parcel.api';
import { ApproveReconciliationCaseDialog } from './approve-reconciliation-case-dialog';
import { CreateReconciliationCaseDialog } from './create-reconciliation-case-dialog';
import { ExecuteReconciliationCaseDialog } from './execute-reconciliation-case-dialog';
import { ParcelReconciliationTable } from './parcel-reconciliation-table';
import { UndoReconciliationCaseDialog } from './undo-reconciliation-case-dialog';
import { useReconciliationCaseList } from './use-reconciliation-case-list';

export function ParcelReconciliationCasesPage() {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search')?.trim() ?? '';
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const branchId = user?.branch?.id ?? null;

  const canRequest = (user?.permissions ?? []).includes(
    PermissionKeys.CanRequestParcelReconciliation,
  );
  const canApprove = (user?.permissions ?? []).includes(
    PermissionKeys.CanApproveParcelReconciliation,
  );
  const canExecute = (user?.permissions ?? []).includes(
    PermissionKeys.CanExecuteParcelReconciliation,
  );
  const canUndo = (user?.permissions ?? []).includes(PermissionKeys.CanReverseParcelReconciliation);

  const list = useReconciliationCaseList({ companyId, branchId, initialSearch });
  const refetch = list.listQuery.refetch;

  const [createOpen, setCreateOpen] = useState(false);
  const [approvingCase, setApprovingCase] = useState<ParcelReconciliationCaseRow | null>(null);
  const [executingCase, setExecutingCase] = useState<ParcelReconciliationCaseRow | null>(null);
  const [undoingCase, setUndoingCase] = useState<ParcelReconciliationCaseRow | null>(null);

  return (
    <ListPage
      title="Parcel Reconciliation Cases"
      description="Investigate by booking or telephone, then request, independently approve, and apply corrections to the transaction's original shift."
      actions={canRequest ? <Button onClick={() => setCreateOpen(true)}>New Case</Button> : null}
    >
      <ParcelReconciliationTable
        list={list}
        canApprove={canApprove}
        canExecute={canExecute}
        canUndo={canUndo}
        onApproveCase={setApprovingCase}
        onExecuteCase={setExecutingCase}
        onUndoCase={setUndoingCase}
      />

      <CreateReconciliationCaseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        companyId={companyId}
        branchId={branchId}
        onCreated={refetch}
      />

      <ApproveReconciliationCaseDialog
        key={approvingCase?.id ?? 'no-approval'}
        reconciliationCase={approvingCase}
        onClose={() => setApprovingCase(null)}
        onApproved={refetch}
      />

      <ExecuteReconciliationCaseDialog
        key={executingCase?.id ?? 'no-execution'}
        reconciliationCase={executingCase}
        onClose={() => setExecutingCase(null)}
        onExecuted={refetch}
      />

      <UndoReconciliationCaseDialog
        key={undoingCase?.id ?? 'no-undo'}
        reconciliationCase={undoingCase}
        onClose={() => setUndoingCase(null)}
        onUndone={refetch}
      />
    </ListPage>
  );
}
