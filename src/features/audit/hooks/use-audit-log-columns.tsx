import { reportText } from '@/shared/reporting/report-text';
import { useMemo } from 'react';
import { StackedCell, type StackedCellLine, type VxColumnDef } from '@/shared/datatable';
import type { EntityAuditLog } from '../api';
import { auditRecordLabel, formatAuditDateTime } from '../report-utils';

type Line = (row: EntityAuditLog) => StackedCellLine | null;

interface Options {
  /** Header of the affected-record group: "Record" (module + reference) or "Role". */
  recordHeader?: string;
  /** Hide the Module line (reports fixed to one module). */
  hideModule?: boolean;
  /** Label of the actor line: "By" or "Changed by". */
  actorLabel?: string;
  /** Extra lines under the action, such as the risk signal or permission count. */
  eventLines?: readonly Line[];
}

const actorName = (row: EntityAuditLog) => reportText(row.actorUserName);
const NO_LINES: readonly Line[] = [];

/**
 * Audit log columns: Recorded (At, By), Record (Module, Reference) and Event (Action, extra lines,
 * Message). Each group keeps the sort id of its first field.
 */
export function useAuditLogColumns({
  recordHeader = 'Record',
  hideModule = false,
  actorLabel = 'By',
  eventLines = NO_LINES,
}: Options = {}) {
  return useMemo<VxColumnDef<EntityAuditLog>[]>(
    () => [
      {
        id: 'createdAtLabel',
        header: 'Recorded',
        accessorFn: (row) => formatAuditDateTime(row.createdAt),
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'At', value: formatAuditDateTime(row.original.createdAt), strong: true },
              { label: actorLabel, value: actorName(row.original) },
            ]}
          />
        ),
      },
      {
        accessorKey: hideModule ? 'entityLabel' : 'entityType',
        header: recordHeader,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              hideModule ? null : { label: 'Module', value: row.original.entityType, strong: true },
              { label: hideModule ? 'Name' : 'Reference', value: auditRecordLabel(row.original) },
            ]}
          />
        ),
      },
      {
        accessorKey: 'action',
        header: 'Event',
        cell: ({ row }) => (
          <StackedCell
            className="max-w-96"
            lines={[
              { label: 'Action', value: row.original.action, strong: true },
              ...eventLines.map((line) => line(row.original)),
              { label: 'Message', value: reportText(row.original.message) },
            ]}
          />
        ),
      },
    ],
    [actorLabel, eventLines, hideModule, recordHeader],
  );
}
