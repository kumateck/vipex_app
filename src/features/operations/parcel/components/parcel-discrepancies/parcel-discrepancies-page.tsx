import { ListPage } from '@/shared/layout';
import { DiscrepancyDetailDialog } from './discrepancy-detail-dialog';
import { ParcelDiscrepanciesTable } from './parcel-discrepancies-table';
import { ResolveDiscrepancyDialog } from './resolve-discrepancy-dialog';
import { useParcelDiscrepancies } from './use-parcel-discrepancies';

/** Parcel discrepancies (ERP list template). */
export function ParcelDiscrepanciesPage() {
  const { table, listQuery, branchNameById, resolve, view } = useParcelDiscrepancies();
  return (
    <ListPage
      title="Parcel Discrepancies"
      description="Open discrepancy records. Resolving an incoming record-not-physical parcel returns it to In Transit (Incoming) for receive confirmation."
    >
      <ParcelDiscrepanciesTable
        table={table}
        listQuery={listQuery}
        branchNameById={branchNameById}
        onResolve={resolve.setRow}
        onView={view.setRow}
      />

      <DiscrepancyDetailDialog
        row={view.row}
        branchNameById={branchNameById}
        onClose={() => view.setRow(null)}
      />

      <ResolveDiscrepancyDialog
        row={resolve.row}
        isResolving={resolve.isResolving}
        onClose={() => resolve.setRow(null)}
        onResolve={resolve.handleResolve}
      />
    </ListPage>
  );
}
