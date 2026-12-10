import { useMemo } from 'react';
import { ClientDataTable, useClientSearch } from '@/shared/datatable';
import { FilterBar, ListPage } from '@/shared/layout';
import type { PreviousConsignmentRow } from '../../api/parcel.api';
import { ConsignmentPrintController } from '../parcel-processed-consignment';
import { PreviousConsignmentsFilters } from './components/previous-consignments-filters';
import { usePreviousConsignmentColumns } from './hooks/use-previous-consignment-columns';
import { usePreviousConsignments } from './hooks/use-previous-consignments';

const NONE: PreviousConsignmentRow[] = [];
const getRowId = (row: PreviousConsignmentRow) => row.id;
const toText = (row: PreviousConsignmentRow) => row.code;

export function PreviousConsignmentsPage() {
  const state = usePreviousConsignments();
  const all = useMemo(() => state.history.data ?? NONE, [state.history.data]);
  const search = useClientSearch(all, toText);
  const columns = usePreviousConsignmentColumns(state.printingId, state.printConsignment);
  const { history } = state;

  return (
    <ListPage
      title="Previous Consignments"
      description="Retrieve saved consignments by a specific date or inclusive date range, then print the manifest again."
      aboveTable={
        <PreviousConsignmentsFilters
          branches={state.branches}
          isHeadOffice={state.isHeadOffice}
          isLoading={history.isFetching}
          range={state.range}
          sourceId={state.sourceId}
          onRangeChange={state.setRange}
          onSearch={state.search}
          onSourceChange={state.setSourceId}
        />
      }
    >
      <ClientDataTable
        label="Previous consignments"
        tableId="previous-consignments"
        columns={columns}
        getRowId={getRowId}
        rows={search.rows}
        initialPageSize={10}
        loading={history.isFetching && !history.data}
        refreshing={history.isFetching && Boolean(history.data)}
        error={history.error ? 'Previous consignments could not be loaded.' : null}
        onRetry={() => void history.refetch()}
        emptyTitle={
          state.appliedQuery
            ? 'No consignments found for the selected date range.'
            : 'Select a date or date range to retrieve previous consignments.'
        }
        toolbar={
          state.appliedQuery ? (
            <FilterBar
              search={{
                value: search.search,
                onChange: search.setSearch,
                placeholder: 'Search consignment number',
              }}
              active={search.searching}
              onReset={() => search.setSearch('')}
            />
          ) : null
        }
      />
      <ConsignmentPrintController
        duplicate
        payload={state.printPayload}
        onPrinted={() => state.setPrintPayload(null)}
      />
    </ListPage>
  );
}
