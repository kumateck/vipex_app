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
  const { options, draft, stock, update, filters, headOffice, self, user } = state;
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
        <PeriodControls draft={draft} stock={stock} update={update} />
        {headOffice ? (
          <Field
            label="Branch"
            all="All branches"
            rows={data.branches}
            value={draft.branchId}
            change={(branchId) => update({ branchId })}
          />
        ) : null}
        <Field
          label={stock ? 'Pickup location' : 'Cashier location'}
          all="All locations"
          rows={filters.locations}
          value={draft.locationId}
          change={(locationId) => update({ locationId })}
        />
        {!self ? (
          <Field
            label={stock ? 'Receiving department' : 'Department'}
            all="All departments"
            rows={data.departments}
            value={draft.departmentId}
            change={(departmentId) => update({ departmentId })}
          />
        ) : null}
        {stock ? (
          <Field
            label="Receiving office"
            all="All offices"
            rows={filters.offices}
            value={draft.officeId}
            change={(officeId) => update({ officeId })}
          />
        ) : !self ? (
          <Field
            label="Cashier"
            all="All cashiers"
            rows={filters.cashiers}
            value={draft.cashierId}
            change={(cashierId) => update({ cashierId })}
          />
        ) : null}
        {stock && draft.mode !== 'through' ? (
          <Choice
            label="Parcels"
            value={draft.waitingOnly ? 'waiting' : 'all'}
            items={[
              ['waiting', 'Awaiting pickup now'],
              ['all', 'All received'],
            ]}
            onChange={(v) => update({ waitingOnly: v === 'waiting' })}
          />
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Button disabled={loading || !!filters.error} onClick={run}>
          {loading ? 'Loading…' : detail ? 'Load report' : 'View statistics'}
        </Button>
        {!headOffice ? <span>{user?.branch?.name}</span> : null}
        {self ? <span>{user?.fullname} · My sales</span> : null}
        {draft.mode === 'through' ? (
          <span>Only parcels still awaiting pickup are included.</span>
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
