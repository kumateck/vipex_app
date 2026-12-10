import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useEntityForm, useFormServerError } from '@/shared/forms';
import {
  useCreateBankSettlementMutation,
  useCreateReconciliationSessionMutation,
  useListReconciliationBranchOptionsQuery,
} from '../api/reconciliation.api';
import {
  EMPTY_SESSION,
  EMPTY_SETTLEMENT,
  sessionFields,
  sessionFormSchema,
  settlementFields,
  settlementFormSchema,
  toSessionPayload,
  toSettlementPayload,
} from '../utils/reconciliation-forms';

function useBranchOptions() {
  const { data: branches = [] } = useListReconciliationBranchOptionsQuery();
  return useMemo(() => branches.map((b) => ({ value: b.id, label: b.name })), [branches]);
}

/** Create a daily cash reconciliation session (same request and messages as before). */
export function useSessionCreateForm() {
  const navigate = useNavigate();
  const branches = useBranchOptions();
  const fields = useMemo(() => sessionFields(branches), [branches]);
  const form = useEntityForm({ schema: sessionFormSchema, defaultValues: EMPTY_SESSION });
  const [createSession] = useCreateReconciliationSessionMutation();
  const server = useFormServerError(
    form,
    fields.map((f) => f.name),
    'Failed to create reconciliation session',
  );
  const backToList = useCallback(() => navigate('/reconciliation/sessions'), [navigate]);
  const { clearServerError, handleServerError } = server;
  const onSubmit = form.handleSubmit(async (values) => {
    clearServerError();
    try {
      await createSession(toSessionPayload(values)).unwrap();
      toast.success('Reconciliation session created');
      backToList();
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });
  return { form, fields, onSubmit, backToList, serverError: server.serverError, clearServerError };
}

/** Create a bank settlement (same request and messages as before). */
export function useSettlementCreateForm() {
  const navigate = useNavigate();
  const branches = useBranchOptions();
  const fields = useMemo(() => settlementFields(branches), [branches]);
  const form = useEntityForm({ schema: settlementFormSchema, defaultValues: EMPTY_SETTLEMENT });
  const [createSettlement] = useCreateBankSettlementMutation();
  const server = useFormServerError(
    form,
    fields.map((f) => f.name),
    'Failed to create bank settlement',
  );
  const backToList = useCallback(() => navigate('/reconciliation/bank-settlements'), [navigate]);
  const { clearServerError, handleServerError } = server;
  const onSubmit = form.handleSubmit(async (values) => {
    clearServerError();
    try {
      await createSettlement(toSettlementPayload(values)).unwrap();
      toast.success('Bank settlement created');
      backToList();
    } catch (error) {
      toast.error(handleServerError(error));
    }
  });
  return { form, fields, onSubmit, backToList, serverError: server.serverError, clearServerError };
}
