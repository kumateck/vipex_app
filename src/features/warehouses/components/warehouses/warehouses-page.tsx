import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, ListPage, PageShell } from '@/shared/layout';
import type { Warehouse } from '../../api/warehouses.api';
import { useWarehousesPage } from '../../hooks/use-warehouses-page';
import { useWarehouseColumns } from './use-warehouse-columns';
import { WarehouseFormCard } from './warehouse-form-card';
import { WarehousesDeleteDialog } from './warehouses-delete-dialog';

const getRowId = (row: Warehouse) => row.id;
const PAGE_SIZES = [10, 20, 50] as const;
const TITLE = 'Warehouse Management';
const DESCRIPTION =
  'Manage branch-owned warehouses that can hold parcels before they are returned to the main office or sent to a location.';

export function WarehousesPage() {
  const page = useWarehousesPage();
  const { search, setForm } = page;
  const columns = useWarehouseColumns({
    branchName: page.branchName,
    canUpdate: page.canUpdate,
    canDelete: page.canDelete,
    onEdit: page.handleEdit,
    onDelete: page.setDeleteTarget,
  });

  if (!page.canRead) {
    return (
      <PageShell>
        <Card>
          <CardHeader>
            <CardTitle>Warehouse Management Restricted</CardTitle>
            <CardDescription>
              Your role does not include permission to view warehouses.
            </CardDescription>
          </CardHeader>
        </Card>
      </PageShell>
    );
  }

  return (
    <ListPage title={TITLE} description={DESCRIPTION}>
      <div className="grid gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
        <WarehouseFormCard
          branchOptions={page.branchOptions}
          canCreate={page.canCreate}
          canUpdate={page.canUpdate}
          editing={page.editing}
          form={page.form}
          isCreating={page.isCreating}
          isUpdating={page.isUpdating}
          onActiveChange={(active) => setForm((current) => ({ ...current, active }))}
          onBranchChange={(branchId) => setForm((current) => ({ ...current, branchId }))}
          onClear={page.resetForm}
          onDescriptionChange={(description) => setForm((current) => ({ ...current, description }))}
          onNameChange={(name) => setForm((current) => ({ ...current, name }))}
          onSave={() => void page.handleSave()}
        />
        <ClientDataTable
          label="Warehouses"
          tableId="warehouses"
          columns={columns}
          getRowId={getRowId}
          rows={search.rows}
          initialPageSize={10}
          pageSizes={PAGE_SIZES}
          loading={page.result.isLoading}
          refreshing={page.result.isFetching && !page.result.isLoading}
          error={page.result.error ? 'Warehouses could not be loaded.' : null}
          onRetry={() => void page.result.refetch()}
          emptyTitle={search.searching ? 'No warehouses match this search' : 'No warehouses yet'}
          emptyDescription="These warehouses can be used as parcel holding points inside a branch."
          toolbar={
            <FilterBar
              search={{
                value: search.search,
                onChange: search.setSearch,
                placeholder: 'Search warehouses',
              }}
              active={search.searching}
              onReset={() => search.setSearch('')}
            />
          }
        />
      </div>

      <WarehousesDeleteDialog
        open={Boolean(page.deleteTarget)}
        isDeleting={page.isDeleting}
        canDelete={page.canDelete}
        onClose={() => page.setDeleteTarget(null)}
        onConfirm={() => void page.handleDelete()}
      />
    </ListPage>
  );
}
