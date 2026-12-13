import { t, type Static } from 'elysia';
import { DateTimeStr, PaginationMetaSchema, UUID } from '@/server/schemas/common';

const timestamp = t.String({ format: 'date-time', pattern: '(?:Z|[+-][0-9]{2}:[0-9]{2})$' });

export const auditSignalQuery = t.Optional(
  t.Union([
    t.Literal('override'),
    t.Literal('reject'),
    t.Literal('failed'),
    t.Literal('delete'),
    t.Literal('suspicious'),
  ]),
);

export const auditReportQuery = t.Object({
  page: t.Optional(t.Integer({ minimum: 1, maximum: 2_147_483_647 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  from: t.Optional(timestamp),
  to: t.Optional(timestamp),
  actorUserId: t.Optional(UUID),
  entityType: t.Optional(t.String({ minLength: 1, maxLength: 100 })),
  entityId: t.Optional(t.String({ minLength: 1, maxLength: 25 })),
  action: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
  search: t.Optional(t.String({ maxLength: 255 })),
});

export const auditReportResponse = t.Object({
  data: t.Array(
    t.Object({
      id: t.String(),
      companyId: t.String(),
      actorUserId: t.Nullable(t.String()),
      actorUserName: t.Nullable(t.String()),
      entityType: t.String(),
      entityId: t.Nullable(t.String()),
      entityLabel: t.Nullable(t.String()),
      action: t.String(),
      message: t.Nullable(t.String()),
      metadata: t.Unknown(),
      createdAt: DateTimeStr,
    }),
  ),
  meta: PaginationMetaSchema,
});

export type AuditReportQuery = Static<typeof auditReportQuery> & {
  signal?: Static<typeof auditSignalQuery>;
};
