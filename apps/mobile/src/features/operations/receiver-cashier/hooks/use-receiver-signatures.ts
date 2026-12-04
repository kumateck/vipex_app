import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AppState } from 'react-native';
import { useAuth } from '@mobile/providers/auth-provider';
import { getMobileErrorMessage } from '@mobile/lib/mobile-error-message';
import { refreshRetryDelay, shouldShowRefreshError } from '@/shared/realtime/refresh-backoff';
import { RECEIVER_HANDOVER_LIST_POLL_MS } from '@/shared/shipments/receiver-cashier-signature';
import { saveReceiverSignature, watchReceiverSignatures } from '../services';
import type { PendingReceiverHandoverRow, ReceiverHandoverPage } from '../types';

export function useReceiverSignatures(branchId: string | undefined, allowed: boolean) {
  const { withAuth } = useAuth();
  const [query, setQuery] = useState<{ search: string; after?: string }>({ search: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState<{ key: string; page: ReceiverHandoverPage }>();
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [selected, setSelected] = useState<PendingReceiverHandoverRow>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const locked = useRef(false);
  const refresh = () => setRefreshKey((key) => key + 1);
  const scopeKey = JSON.stringify([branchId, query.search, query.after, refreshKey]);

  useFocusEffect(
    useCallback(() => {
      if (!allowed || !branchId) return;
      let stopped = false;
      let revision: string | undefined;
      let busy = false;
      let failures = 0;
      let hasPage = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let isActive = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
      const load = async () => {
        if (stopped || busy || !isActive) return;
        busy = true;
        let delay = RECEIVER_HANDOVER_LIST_POLL_MS;
        try {
          const result = await withAuth((token) =>
            watchReceiverSignatures(token, {
              ...query,
              since: revision,
              ifChanged: revision ? '1' : undefined,
              wait: '0',
            }),
          );
          if (stopped) return;
          revision = result.revision;
          failures = 0;
          // An unchanged reply keeps the page already shown.
          if (!('unchanged' in result)) {
            hasPage = true;
            setData({ key: scopeKey, page: result });
          }
          setLoadError('');
        } catch (error) {
          if (stopped) return;
          failures += 1;
          // Keep shown signatures through brief failures and back off while the server struggles.
          if (shouldShowRefreshError(hasPage, failures)) {
            setLoadError(getMobileErrorMessage(error, 'Unable to load signatures.'));
          }
          delay = refreshRetryDelay(failures);
        } finally {
          busy = false;
          if (!stopped && isActive) timer = setTimeout(() => void load(), delay);
        }
      };
      const appState = AppState.addEventListener('change', (state) => {
        isActive = state === 'active';
        clearTimeout(timer);
        if (isActive) void load();
      });
      void load();
      return () => {
        stopped = true;
        clearTimeout(timer);
        appState.remove();
      };
    }, [allowed, branchId, query, scopeKey, withAuth]),
  );

  const select = (row: PendingReceiverHandoverRow) => {
    setSaved('');
    setSaveError('');
    setSelected(row);
  };
  const submit = async (image: string) => {
    if (!selected || locked.current) return;
    locked.current = true;
    setSaving(true);
    setSaveError('');
    try {
      await withAuth((token) => saveReceiverSignature(token, selected, image));
      setSelected(undefined);
      setSaved(
        `Signature saved for ${selected.trackingCode}. The cashier can confirm receipt on desktop.`,
      );
      refresh();
    } catch (error) {
      setSaveError(getMobileErrorMessage(error, 'Unable to save the signature. Try again.'));
    } finally {
      setSaving(false);
      locked.current = false;
    }
  };

  return {
    page: data?.key === scopeKey ? data.page : undefined,
    loadError,
    saveError,
    saved,
    selected,
    saving,
    select,
    submit,
    close: () => {
      if (!locked.current) setSelected(undefined);
    },
    search: (search: string) => setQuery({ search: search.trim() }),
    firstPage: () => setQuery({ search: query.search }),
    nextPage: (after: string) => setQuery({ ...query, after }),
    hasPrevious: Boolean(query.after),
    refresh,
  };
}
