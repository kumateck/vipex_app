import { api } from '@/services/api';
import type {
  Operation,
  OperationOptions,
  OperationQuery,
  OperationsResult,
} from '@/shared/reporting';

export const operationsApi = api.injectEndpoints({
  endpoints: (build) => ({
    operationOptions: build.query<OperationOptions, { kind: Operation; viewer: string }>({
      query: ({ kind }) => '/reports/' + kind + '/options',
    }),
    operationsReport: build.query<
      OperationsResult,
      { kind: Operation; viewer: string; params: OperationQuery }
    >({
      query: ({ kind, params }) => ({ url: '/reports/' + kind, params }),
      keepUnusedDataFor: 0,
    }),
  }),
});
