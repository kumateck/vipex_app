import { useCallback, useMemo, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { useServerTable } from '@/shared/datatable';
import { PermissionKeys } from '@/shared/permissions/constants';
import { useAuthStore, type AuthUser } from '@/stores/auth-store';
import {
  useApproveLeaveRequestByManagerMutation,
  useApproveLeaveRequestMutation,
  useCreateLeaveRequestMutation,
  useListEmployeeOptionsQuery,
  useListLeaveRequestsQuery,
  useListLeaveTypeOptionsQuery,
  useRejectLeaveRequestByManagerMutation,
  useRejectLeaveRequestMutation,
  useUpdateLeaveRequestMutation,
  type LeaveRequest,
} from '../api/hr.api';
import { fromDateParam, toDateParam, todayDateParam } from '../utils/attendance';

const blankForm = () => ({
  employeeId: '',
  leaveTypeId: '',
  dateFrom: todayDateParam(),
  dateTo: todayDateParam(),
  reason: '',
  isEmergency: 'false',
});

/** Leave requests: paged list, request/edit dialog, and manager and HR approve/reject. */
export function useLeaveRequestsPage() {
  const table = useServerTable();
  const result = useListLeaveRequestsQuery({ page: table.page, pageSize: table.pageSize });
  const { data: leaveTypeOptions = [] } = useListLeaveTypeOptionsQuery();
  const { data: employees = [] } = useListEmployeeOptionsQuery();
  const authUser = useAuthStore((state) => state.user as AuthUser | null);
  const permissions = useMemo(() => new Set(authUser?.permissions ?? []), [authUser?.permissions]);
  const canCreate = permissions.has(PermissionKeys.CanCreateLeaveRequest);

  const [form, setForm] = useState(blankForm);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [createRequest, { isLoading: creating }] = useCreateLeaveRequestMutation();
  const [updateRequest, { isLoading: updating }] = useUpdateLeaveRequestMutation();
  const [managerApprove, { isLoading: managerApproving }] =
    useApproveLeaveRequestByManagerMutation();
  const [managerReject, { isLoading: managerRejecting }] = useRejectLeaveRequestByManagerMutation();
  const [approve, { isLoading: approving }] = useApproveLeaveRequestMutation();
  const [reject, { isLoading: rejecting }] = useRejectLeaveRequestMutation();

  const set = useCallback(
    <K extends keyof ReturnType<typeof blankForm>>(key: K) =>
      (value: ReturnType<typeof blankForm>[K]) =>
        setForm((current) => ({ ...current, [key]: value })),
    [],
  );

  const onDialogOpenChange = useCallback((open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingId(null);
      setForm(blankForm());
    }
  }, []);

  const openCreate = useCallback(() => {
    setEditingId(null);
    setForm(blankForm());
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((request: LeaveRequest) => {
    setEditingId(request.id);
    setForm({
      employeeId: request.employeeId,
      leaveTypeId: request.leaveTypeId,
      dateFrom: request.dateFrom.slice(0, 10),
      dateTo: request.dateTo.slice(0, 10),
      reason: request.reason ?? '',
      isEmergency: request.isEmergency ? 'true' : 'false',
    });
    setDialogOpen(true);
  }, []);

  // Same body and behaviour as before: errors propagate to the global error handler.
  const submit = useCallback(async () => {
    const payload = {
      employeeId: form.employeeId,
      leaveTypeId: form.leaveTypeId,
      dateFrom: form.dateFrom,
      dateTo: form.dateTo,
      isEmergency: form.isEmergency === 'true',
      reason: form.reason.trim() || null,
    };
    if (editingId) await updateRequest({ id: editingId, body: payload }).unwrap();
    else await createRequest(payload).unwrap();
    onDialogOpenChange(false);
  }, [createRequest, editingId, form, onDialogOpenChange, updateRequest]);

  const range: DateRange = { from: fromDateParam(form.dateFrom), to: fromDateParam(form.dateTo) };
  const setRange = useCallback((value: DateRange | undefined) => {
    setForm((current) => ({
      ...current,
      dateFrom: toDateParam(value?.from),
      dateTo: toDateParam(value?.to),
    }));
  }, []);

  const actions = useMemo(
    () => ({
      onManagerApprove: async (id: string) => void (await managerApprove(id).unwrap()),
      onManagerReject: async (id: string) =>
        void (await managerReject({ id, reason: null }).unwrap()),
      onApprove: async (id: string) => void (await approve(id).unwrap()),
      onReject: async (id: string) => void (await reject({ id, reason: null }).unwrap()),
    }),
    [approve, managerApprove, managerReject, reject],
  );

  const submitting = creating || updating;
  const pending = useMemo(
    () => ({ submitting, managerApproving, managerRejecting, approving, rejecting }),
    [approving, managerApproving, managerRejecting, rejecting, submitting],
  );

  return {
    table,
    result,
    employees,
    leaveTypeOptions,
    currentEmployeeId: authUser?.employeeId ?? null,
    permissions,
    canCreate,
    dialog: {
      open: dialogOpen,
      mode: editingId ? ('edit' as const) : ('create' as const),
      form,
      range,
      setRange,
      setEmployeeId: set('employeeId'),
      setLeaveTypeId: set('leaveTypeId'),
      setReason: set('reason'),
      setIsEmergency: set('isEmergency'),
      onOpenChange: onDialogOpenChange,
      submit,
    },
    openCreate,
    openEdit,
    actions,
    pending,
  };
}
