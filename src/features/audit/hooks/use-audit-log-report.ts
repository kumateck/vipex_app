import { useMemo } from 'react';
import type { ServerListQuery } from '@/services/rtk-query';
import { serverListProps, useServerTable } from '@/shared/datatable';
import { useListAuditLogsQuery, type EntityAuditLog } from '../api';

export type AuditFilters = {
  actorUserId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  action?: string | null;
  from?: string | null;
  to?: string | null;
};

const NONE: EntityAuditLog[] = [];

/**
 * Server-paged audit log list (`GET /audit/logs`) with search, paging and sorting. `adjust` can
 * rewrite the request before it is sent (the suspicious-changes report adds its signal keyword).
 */
export function useAuditLogReport(
  filters: AuditFilters,
  adjust?: (request: ServerListQuery<AuditFilters>) => ServerListQuery<AuditFilters>,
) {
  const table = useServerTable({ filters });
  const request = useMemo(
    () => (adjust ? adjust(table.request) : table.request),
    [adjust, table.request],
  );
  const result = useListAuditLogsQuery(request);
  return {
    table,
    result,
    rows: result.data?.data ?? NONE,
    tableProps: serverListProps(table, result, 'Audit events could not be loaded.'),
  };
}
