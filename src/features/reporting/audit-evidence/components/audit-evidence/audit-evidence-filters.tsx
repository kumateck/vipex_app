import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AUDIT_ALL_BRANCHES, type AuditEvidenceState } from '../../hooks/use-audit-evidence';
import type { AuditEvidenceReportKey } from '../../types/audit-evidence.types';

const GROUPS = ['Financial evidence', 'Parcel operations'] as const;

/** Report, period, branch (head office) and the report's own exceptions filter, then Load. */
export function AuditEvidenceFilters({ state }: { state: AuditEvidenceState }) {
  const flag = state.definition?.flag;
  return (
    <form
      className="grid gap-3 rounded-md border p-3 md:grid-cols-2 xl:grid-cols-[minmax(14rem,1fr)_minmax(16rem,1fr)_minmax(12rem,1fr)_auto_auto] xl:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        state.load();
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="audit-evidence-report">Report</Label>
        <Select
          value={state.report}
          onValueChange={(value) => state.setReport(value as AuditEvidenceReportKey)}
        >
          <SelectTrigger id="audit-evidence-report" className="w-full">
            <SelectValue placeholder="Choose a report" />
          </SelectTrigger>
          <SelectContent>
            {GROUPS.map((group) => {
              const items = state.reports.filter((report) => report.group === group);
              if (items.length === 0) return null;
              return (
                <SelectGroup key={group}>
                  <SelectLabel>{group}</SelectLabel>
                  {items.map((report) => (
                    <SelectItem key={report.key} value={report.key}>
                      {report.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              );
            })}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Period</Label>
        <DateRangePicker value={state.range} onChange={state.setRange} placeholder="Choose dates" />
      </div>
      {state.isHeadOffice ? (
        <div className="space-y-1.5">
          <Label htmlFor="audit-evidence-branch">Branch</Label>
          <Select value={state.branchId} onValueChange={state.setBranchId}>
            <SelectTrigger id="audit-evidence-branch" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={AUDIT_ALL_BRANCHES}>All branches</SelectItem>
              {state.branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {flag ? (
        <div className="flex h-control items-center gap-2">
          <Checkbox
            id="audit-evidence-flag"
            checked={state.flag}
            onCheckedChange={(value) => state.setFlag(value === true)}
          />
          <Label htmlFor="audit-evidence-flag">{flag.label}</Label>
        </div>
      ) : null}
      <Button type="submit" disabled={!state.report}>
        Load report
      </Button>
      {state.definition ? (
        <p className="text-muted-foreground text-xs md:col-span-full">
          {state.definition.description}
        </p>
      ) : null}
    </form>
  );
}
