import { Elysia, t } from 'elysia';
import { authPlugin, requireAuth, requirePermissions } from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { PermissionKeys, type PermissionKey } from '@/shared/permissions/constants';
import { evidenceRegisterQuery } from '../evidence/query';
import { getEvidenceRegister } from '../evidence/register';
import { resolveEvidenceScope } from '../evidence/scope';
import { listConsignmentReceiving } from './consignment.repository';
import { listDiscrepancies } from './discrepancy.repository';
import { listParcelLifecycle } from './parcel.repository';
import { listReconciliationCases } from './reconciliation.repository';
import { listInternalTransfers } from './transfer.repository';

function reportAccess(permission: PermissionKey, operationId: string, summary: string) {
  return {
    beforeHandle: [requireAuth(), requirePermissions(permission)],
    detail: { tags: ['Audit', 'Reporting'], summary, operationId },
  };
}

const parcelId = t.Optional(UUID);
const consignmentId = t.Optional(UUID);
const exceptionsOnly = t.Optional(t.Boolean());
const openOnly = t.Optional(t.Boolean());
const custodyAccess = PermissionKeys.CanViewAuditParcelOperations;
const exceptionAccess = PermissionKeys.CanViewAuditParcelExceptions;

export const auditOperationsRoutes = new Elysia({
  name: 'audit-operations',
  prefix: '/audit/operations',
})
  .use(authPlugin)
  .get(
    '/parcel-lifecycle',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveEvidenceScope(user!, query);
      return getEvidenceRegister(
        'parcel-lifecycle',
        query,
        scope,
        (tx, limit, offset) => listParcelLifecycle(tx, scope, query, limit, offset),
        null,
      );
    },
    {
      query: t.Object({ ...evidenceRegisterQuery, parcelId, exceptionsOnly }),
      ...reportAccess(
        custodyAccess,
        'getAuditParcelLifecycle',
        'Parcel bookings, receiving, delivery and current custody',
      ),
    },
  )
  .get(
    '/consignment-receiving',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveEvidenceScope(user!, query);
      return getEvidenceRegister(
        'consignment-receiving',
        query,
        scope,
        (tx, limit, offset) => listConsignmentReceiving(tx, scope, query, limit, offset),
        null,
      );
    },
    {
      query: t.Object({ ...evidenceRegisterQuery, consignmentId, exceptionsOnly }),
      ...reportAccess(
        custodyAccess,
        'getAuditConsignmentReceiving',
        'Manifest receiving completeness and missing items',
      ),
    },
  )
  .get(
    '/internal-transfers',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveEvidenceScope(user!, query);
      return getEvidenceRegister(
        'internal-transfers',
        query,
        scope,
        (tx, limit, offset) => listInternalTransfers(tx, scope, query, limit, offset),
        null,
      );
    },
    {
      query: t.Object({
        ...evidenceRegisterQuery,
        transferId: t.Optional(UUID),
        pendingOnly: t.Optional(t.Boolean()),
      }),
      ...reportAccess(
        custodyAccess,
        'getAuditInternalTransfers',
        'Internal custody transfers and receipt acknowledgements',
      ),
    },
  )
  .get(
    '/discrepancies',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveEvidenceScope(user!, query);
      return getEvidenceRegister(
        'discrepancies',
        query,
        scope,
        (tx, limit, offset) => listDiscrepancies(tx, scope, query, limit, offset),
        null,
      );
    },
    {
      query: t.Object({ ...evidenceRegisterQuery, consignmentId, openOnly }),
      ...reportAccess(
        exceptionAccess,
        'getAuditParcelDiscrepancies',
        'Reported missing or unmatched parcels and resolutions',
      ),
    },
  )
  .get(
    '/reconciliation-cases',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveEvidenceScope(user!, query);
      return getEvidenceRegister('reconciliation-cases', query, scope, (tx, limit, offset) =>
        listReconciliationCases(tx, scope, query, limit, offset),
      );
    },
    {
      query: t.Object({ ...evidenceRegisterQuery, parcelId, openOnly }),
      ...reportAccess(
        exceptionAccess,
        'getAuditParcelReconciliationCases',
        'Parcel correction requests, decisions and execution',
      ),
    },
  );
