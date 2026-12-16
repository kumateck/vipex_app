import { useCallback, useEffect, useRef, useState } from 'react';
import { listRiderParcels } from '@mobile/features/rider/services/rider-api';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { useAuth } from '@mobile/providers/auth-provider';
import {
  canCompleteRiderDeliveryActions,
  canViewRiderCurrent,
  canViewRiderHistory,
} from '@mobile/lib/permissions';
import type { RiderDoorstepRecord } from '@mobile/types/parcels';
import { subscribeToRiderAssignmentSignals } from '@mobile/features/rider/assignment-realtime';
import { withRiderRequestDeadline } from '../services/rider-request-deadline';

const EMPTY_ROWS: RiderDoorstepRecord[] = [];

export function formatCedisFromPsw(amountPsw?: number) {
  const cedis = (amountPsw ?? 0) / 100;
  return `GH₵ ${cedis.toFixed(2)}`;
}

export function toDateKey(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayDateKey() {
  return toDateKey(new Date().toISOString()) ?? '';
}

export function shiftDateKey(dateKey: string, diff: number) {
  const parsed = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  parsed.setDate(parsed.getDate() + diff);
  return toDateKey(parsed.toISOString()) ?? dateKey;
}

export function isReturnedStatus(status?: string | null) {
  const normalized = (status ?? '').toLowerCase();
  return normalized.includes('return');
}

export function isCompletedStatus(status?: string | null) {
  const normalized = (status ?? '').toLowerCase();
  if (isReturnedStatus(normalized)) return false;
  return (
    normalized.includes('deliver') ||
    normalized.includes('given') ||
    normalized.includes('success') ||
    normalized.includes('complete')
  );
}

export function doorstepToParcelRow(row: RiderDoorstepRecord) {
  return {
    bookingCode: row.bookingCode,
    callSender: row.callSender,
    parcelDetails: row.parcelDetails,
    receiverName: row.receiverName ?? null,
    receiverPhone: row.receiverPhone ?? null,
    senderName: null,
    senderPhone: null,
    status: row.deliveryStatus,
    isDeleted: false,
  };
}

export function useRiderBoardData(view: 'current' | 'history' = 'current') {
  const { session, withAuth } = useAuth();
  const permissions = session.user?.permissions ?? [];
  const canView =
    view === 'current' ? canViewRiderCurrent(permissions) : canViewRiderHistory(permissions);
  const canCompleteDelivery = canCompleteRiderDeliveryActions(permissions);
  const riderUserId = session.user?.id ?? session.user?.sub;
  const scope = JSON.stringify([riderUserId, session.user?.branch?.id, view]);
  const [result, setResult] = useState<{ scope: string; rows: RiderDoorstepRecord[] }>();
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<{ scope: string; message: string }>();
  const active = useRef<Promise<void> | null>(null);

  const load = useCallback(
    (replace = false) => {
      if (!riderUserId || !canView) return Promise.resolve();
      if (active.current && !replace) return active.current;
      setLoading(true);
      setFailure(undefined);
      const task = withRiderRequestDeadline(
        () => withAuth((token) => listRiderParcels(token, riderUserId, view)),
        20_000,
        'The server took too long to respond. Check your connection and try again.',
      )
        .then(({ rows }) => {
          if (active.current === task) setResult({ scope, rows: rows ?? [] });
        })
        .catch((error: unknown) => {
          if (active.current !== task) return;
          const message = getMobileErrorMessage(error, 'Check your connection and try again.');
          setFailure({ scope, message });
        })
        .finally(() => {
          if (active.current !== task) return;
          active.current = null;
          setLoading(false);
        });
      active.current = task;
      return task;
    },
    [canView, riderUserId, scope, view, withAuth],
  );

  useEffect(() => {
    void load();
    const unsubscribe = subscribeToRiderAssignmentSignals(() => void load());
    return () => {
      active.current = null;
      unsubscribe();
    };
  }, [load]);

  const updateRow = useCallback(
    (parcelId: string, patch: Partial<RiderDoorstepRecord>) => {
      setResult((current) =>
        current?.scope === scope
          ? {
              ...current,
              rows: current.rows.map((row) =>
                row.parcelId === parcelId ? { ...row, ...patch } : row,
              ),
            }
          : current,
      );
    },
    [scope],
  );

  const rows = result?.scope === scope ? result.rows : EMPTY_ROWS;
  return {
    canView,
    canCompleteDelivery,
    riderUserId,
    rows,
    hasData: result?.scope === scope,
    load,
    updateRow,
    refreshing: canView && Boolean(riderUserId) && loading,
    loading: (loading || (!result && !failure)) && rows.length === 0,
    error: failure?.scope === scope ? failure.message : null,
  };
}
