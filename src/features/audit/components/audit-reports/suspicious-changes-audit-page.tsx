import { useCallback, useState } from 'react';
import type { ServerListQuery } from '@/services/rtk-query';
import { FilterSelect } from '@/shared/layout';
import type { EntityAuditLog } from '../../api';
import { useAuditDateRange } from '../../hooks/use-audit-date-range';
import { useAuditLogColumns } from '../../hooks/use-audit-log-columns';
import { useAuditLogReport, type AuditFilters } from '../../hooks/use-audit-log-report';
import { ALL_AUDIT, AUDIT_RISK_OPTIONS, mapRiskFlag } from '../../utils/audit-report-options';
import { AuditReportView } from '../audit-report-page/audit-report-view';

const getRowId = (row: EntityAuditLog) => row.id;
const EVENT_LINES = [(row: EntityAuditLog) => ({ label: 'Signal', value: mapRiskFlag(row) })];

/** High-risk audit events: overrides, rejects, failed attempts and deletions. */
export function SuspiciousChangesAuditPage() {
  const dates = useAuditDateRange();
  const [riskMode, setRiskMode] = useState(ALL_AUDIT);
  // The signal is sent as an extra search keyword, as before.
  const adjust = useCallback(
    (request: ServerListQuery<AuditFilters>): ServerListQuery<AuditFilters> => {
      if (riskMode === ALL_AUDIT) return request;
      const existing = (request.search ?? '').trim();
      return { ...request, search: existing ? `${existing} ${riskMode}` : riskMode };
    },
    [riskMode],
  );
  const report = useAuditLogReport(dates.filters, adjust);
  const columns = useAuditLogColumns({ eventLines: EVENT_LINES });
  const { setSearch } = report.table;
  const { setFrom, setTo } = dates;
  const reset = useCallback(() => {
    setSearch('');
    setFrom('');
    setTo('');
    setRiskMode(ALL_AUDIT);
  }, [setFrom, setSearch, setTo]);

  return (
    <AuditReportView
      title="Suspicious Changes"
      description="Monitor high-risk audit events such as overrides, rejects, failed attempts, and deletions."
      tableId="audit-suspicious-changes"
      columns={columns}
      getRowId={getRowId}
      table={report.table}
      tableProps={report.tableProps}
      dates={dates}
      searchPlaceholder="Search action or message"
      filtered={riskMode !== ALL_AUDIT}
      onReset={reset}
      auditRows={report.rows}
      exportPrefix="audit-suspicious-changes"
      loading={report.result.isLoading}
      filters={
        <FilterSelect
          label="Signal type"
          allLabel="All suspicious signals"
          value={riskMode}
          onChange={setRiskMode}
          options={AUDIT_RISK_OPTIONS}
          className="w-52"
        />
      }
    />
  );
}
