import { t } from 'elysia';
import { UUID } from '@/server/schemas/common';

export const evidencePeriodQuery = {
  from: t.String({ format: 'date' }),
  to: t.String({ format: 'date' }),
  branchId: t.Optional(UUID),
};

export const evidenceFormatQuery = t.Optional(t.Union([t.Literal('json'), t.Literal('csv')]));

export const evidenceRegisterQuery = {
  ...evidencePeriodQuery,
  page: t.Optional(t.Integer({ minimum: 1, maximum: 2_147_483_647 })),
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  format: evidenceFormatQuery,
};
