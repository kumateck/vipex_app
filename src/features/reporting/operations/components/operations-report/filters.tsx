import { Button } from '@/components/ui/button';
import { ALL, FilterSelect } from '@/shared/layout';
import type { OperationFilters } from '../../hooks/use-operation-filters';
import { Choice, PeriodControls } from './period-controls';

function Field({
  label,
  all,
  rows,
  value,
  change,
}: {
  label: string;
  all: string;
  rows: { id: string; name: string }[];
  value?: string;
  change: (id?: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-muted-foreground text-xs">{label}</div>
      <FilterSelect
        label={label}
        allLabel={all}
        options={rows.map((row) => ({ label: row.name, value: row.id }))}
        className="w-full"
        value={value ?? ALL}
        onChange={(v) => change(v === ALL ? undefined : v)}
      />
    </div>
  );
}

export function Filters({
  state,
  run,
  loading,
  detail,
}: {
  state: OperationFilters;
  run: () => void;
  loading: boolean;
  detail: boolean;
}) {
  const { options, draft, parcels, transit, outgoing, update, filters, headOffice, self, user } =
    state;
  if (options.isError)
    return (
      <div role="alert">
        Could not load report filters.{' '}
        <Button variant="outline" onClick={() => options.refetch()}>
          Retry
        </Button>
      </div>
    );
  const data = options.currentData;
  if (!filters || !data) return <div role="status">Loading filters…</div>;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <PeriodControls draft={draft} parcels={parcels} transit={!!transit} update={update} />
        {headOffice ? (
          <Field
            label={transit ? (outgoing ? 'Origin branch' : 'Destination branch') : 'Branch'}
            all="All branches"
            rows={data.branches}
            value={draft.branchId}
            change={(branchId) => update({ branchId })}
          />
        ) : null}
        {transit ? (
          <Field
            label={outgoing ? 'Destination branch' : 'Origin branch'}
            all="All branches"
            rows={data.branches}
            value={draft.otherBranchId}
            change={(otherBranchId) => update({ otherBranchId })}
          />
        ) : null}
        <Field
          label={parcels ? 'Pickup location' : 'Cashier location'}
          all="All locations"
          rows={filters.locations}
          value={draft.locationId}
          change={(locationId) => update({ locationId })}
        />
        {!parcels && !self ? (
          <Field
            label="Cashier"
            all="All cashiers"
            rows={filters.cashiers}
            value={draft.cashierId}
            change={(cashierId) => update({ cashierId })}
          />
        ) : null}
        {parcels && (state.byStatus || draft.mode !== 'through') ? (
          <Choice
            label="Parcels"
            value={draft.waitingOnly ? 'waiting' : 'all'}
            items={[
              ['waiting', transit ? 'Still in transit' : 'Awaiting pickup now'],
              ['all', transit ? 'All dispatched' : 'All received'],
            ]}
            onChange={(v) => update({ waitingOnly: v === 'waiting' })}
          />
        ) : null}
        {state.byStatus ? (
          <Field
            label="Status"
            all="All statuses"
            rows={state.statusOptions}
            value={draft.status?.toString()}
            change={(value) => update({ status: value === undefined ? undefined : Number(value) })}
          />
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Button disabled={loading || !!filters.error} onClick={run}>
          {loading ? 'Loading…' : detail ? 'Load report' : 'View statistics'}
        </Button>
        {!headOffice ? (
          <span>
            {transit ? (outgoing ? 'Origin: ' : 'Destination: ') : null}
            {user?.branch?.name}
          </span>
        ) : null}
        {self ? <span>{user?.fullname} · My sales</span> : null}
        {!state.byStatus && draft.mode === 'through' ? (
          <span>Only parcels still {transit ? 'in transit' : 'awaiting pickup'} are included.</span>
        ) : null}
        {filters.error ? (
          <span role="alert" className="text-destructive">
            {filters.error}
          </span>
        ) : null}
      </div>
    </div>
  );
}
