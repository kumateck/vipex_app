import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { EntityAuditHistoryCard } from '@/features/audit/components/entity-audit-history-card';
import { ServerDataTable, serverListProps, type VxColumnDef } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, statusOptions } from '@/shared/layout';
import type { LeaveRequest } from '../../api/hr.api';
import { useLeaveHistory } from '../../hooks/use-leave-history';
import { leaveRequestColumns } from '../../utils/leave-request-columns';
import { LEAVE_STATUS } from '../../utils/leave-status';

const getRowId = (row: LeaveRequest) => row.id;
const STATUS_OPTIONS = statusOptions(LEAVE_STATUS);

/** Leave history (ERP list template) with the audit trail of the chosen request below. */
export function LeaveHistoryPage() {
  const history = useLeaveHistory();
  const { filters, options, setAuditId } = history;

  const columns = useMemo<VxColumnDef<LeaveRequest>[]>(
    () => [
      ...leaveRequestColumns(),
      {
        id: 'audit',
        header: 'Audit',
        enableHiding: false,
        cell: ({ row }) => (
          <Button variant="ghost" size="sm" onClick={() => setAuditId(row.original.id)}>
            History
          </Button>
        ),
      },
    ],
    [setAuditId],
  );

  return (
    <ListPage
      title="Leave history"
      description="Leave requests by employee, type, status and dates. Open History to see who changed a request."
    >
      <ServerDataTable
        label="Leave history"
        tableId="hr-leave-history"
        columns={columns}
        getRowId={getRowId}
        columnToggle
        emptyTitle="No leave history found"
        toolbar={
          <FilterBar active={history.filtered} onReset={history.reset}>
            <FilterSelect
              label="Employee"
              allLabel="All employees"
              value={filters.employeeId}
              onChange={filters.setEmployeeId}
              options={options.employees}
              className="w-56"
            />
            <FilterSelect
              label="Leave type"
              allLabel="All leave types"
              value={filters.leaveTypeId}
              onChange={filters.setLeaveTypeId}
              options={options.leaveTypes}
            />
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              value={filters.status}
              onChange={filters.setStatus}
              options={STATUS_OPTIONS}
              className="w-36"
            />
            <div className="w-64">
              <DateRangePicker
                value={history.range}
                onChange={history.setRange}
                placeholder="Date range"
              />
            </div>
          </FilterBar>
        }
        {...serverListProps(history.table, history.result, 'Leave history could not be loaded.')}
      />
      <EntityAuditHistoryCard
        title="Leave request history"
        entityType="leave_request"
        entityId={history.auditId}
      />
    </ListPage>
  );
}
