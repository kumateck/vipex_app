import { Elysia, t } from 'elysia';
import {
  authPlugin,
  requireAuth,
  requireModuleEnabled,
  requirePermissions,
} from '@/server/plugins/auth';
import { UUID } from '@/server/schemas/common';
import { PermissionKeys } from '@/shared/permissions/constants';
import { listBankEvidence } from './bank.repository';
import { listCashEvidence } from './cash.repository';
import { listLedgerEvidence } from './ledger.repository';
import { listPaymentEvidence } from './payment.repository';
import {
  evidencePeriodQuery as period,
  evidenceFormatQuery as format,
  evidenceRegisterQuery as register,
} from './query';
import { evidenceCsv, getEvidenceRegister } from './register';
import { resolveAccountingEvidenceScope, resolveEvidenceScope } from './scope';
import { getTrialBalanceEvidence, trialBalanceColumns } from './service';

const ledgerAccess = [requireAuth(), requirePermissions(PermissionKeys.CanViewAuditLedgerEvidence)];

export const auditEvidenceRoutes = new Elysia({ name: 'audit-evidence', prefix: '/audit/evidence' })
  .use(authPlugin)
  .get(
    '/trial-balance',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveAccountingEvidenceScope(user!, query);
      const report = await getTrialBalanceEvidence(scope);
      if (query.format === 'csv') {
        return evidenceCsv(
          `trial-balance-${query.from}-${query.to}`,
          trialBalanceColumns,
          report.data,
        );
      }
      return {
        period: { from: query.from, to: query.to, branchId: scope.branchId },
        generatedAt: new Date().toISOString(),
        currency: 'GHS',
        ...report,
      };
    },
    {
      query: t.Object({ ...period, format }),
      beforeHandle: ledgerAccess,
      detail: {
        tags: ['Audit'],
        summary: 'Audit trial balance with opening, activity and closing totals',
        operationId: 'getAuditTrialBalance',
      },
    },
  )
  .get(
    '/journal-lines',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveAccountingEvidenceScope(user!, query);
      return getEvidenceRegister('journal-lines', query, scope, (tx, limit, offset) =>
        listLedgerEvidence(tx, scope, query, limit, offset),
      );
    },
    {
      query: t.Object({
        ...register,
        accountId: t.Optional(UUID),
        entryId: t.Optional(UUID),
        sourceType: t.Optional(t.Integer({ minimum: 0, maximum: 32767 })),
        sourceId: t.Optional(t.String({ minLength: 1, maxLength: 60 })),
      }),
      beforeHandle: ledgerAccess,
      detail: {
        tags: ['Audit'],
        summary: 'Posted journal evidence with source references',
        operationId: 'getAuditJournalLines',
      },
    },
  )
  .get(
    '/cash-confirmations',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveAccountingEvidenceScope(user!, query);
      return getEvidenceRegister('cash-confirmations', query, scope, (tx, limit, offset) =>
        listCashEvidence(tx, scope, query.exceptionsOnly ?? false, limit, offset),
      );
    },
    {
      query: t.Object({ ...register, exceptionsOnly: t.Optional(t.Boolean()) }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanViewAuditCashEvidence)],
      detail: {
        tags: ['Audit'],
        summary: 'Cash confirmation evidence and discrepancies',
        operationId: 'getAuditCashConfirmations',
      },
    },
  )
  .get(
    '/bank-settlements',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveEvidenceScope(user!, query);
      return getEvidenceRegister('bank-settlements', query, scope, (tx, limit, offset) =>
        listBankEvidence(tx, scope, query.exceptionsOnly ?? false, limit, offset),
      );
    },
    {
      query: t.Object({ ...register, exceptionsOnly: t.Optional(t.Boolean()) }),
      beforeHandle: [
        requireAuth(),
        requirePermissions(PermissionKeys.CanViewAuditBankEvidence),
        requireModuleEnabled('reconciliation'),
      ],
      detail: {
        tags: ['Audit'],
        summary: 'Bank settlement evidence and discrepancies',
        operationId: 'getAuditBankSettlements',
      },
    },
  )
  .get(
    '/parcel-payments',
    async ({ user, query, set }) => {
      set.headers['cache-control'] = 'private, no-store';
      const scope = await resolveEvidenceScope(user!, query);
      return getEvidenceRegister('parcel-payments', query, scope, (tx, limit, offset) =>
        listPaymentEvidence(tx, scope, query, limit, offset),
      );
    },
    {
      query: t.Object({
        ...register,
        parcelId: t.Optional(UUID),
        status: t.Optional(
          t.Union([t.Literal('received'), t.Literal('credit'), t.Literal('voided')]),
        ),
      }),
      beforeHandle: [requireAuth(), requirePermissions(PermissionKeys.CanViewAuditPaymentEvidence)],
      detail: {
        tags: ['Audit'],
        summary: 'Parcel receipts, credit and void evidence',
        operationId: 'getAuditParcelPayments',
      },
    },
  );
