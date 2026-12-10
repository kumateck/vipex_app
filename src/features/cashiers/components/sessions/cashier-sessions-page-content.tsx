import { getErrorMessage as getApplicationErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { ListPage } from '@/shared/layout';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth-store';
import { BranchType, CashierType } from '@/db/schemas/enums';
import {
  useCloseSessionMutation,
  useGetCurrentActiveSessionSummaryQuery,
  useListSessionTypesQuery,
  useOpenSessionMutation,
} from '../../api/cashiers.api';
import { CashierOpenSessionCard } from './cashier-open-session-card';
import { CashierSessionsTable } from './cashier-sessions-table';
import { CloseCashierSessionDialog } from './close-cashier-session-dialog';
import { type CashierSessionsView, useCashierSessionList } from './use-cashier-session-list';

const TITLES: Record<CashierSessionsView, string> = {
  all: 'Cashier Sessions',
  open: 'Open Cashier Session',
  active: 'Active Cashier Sessions',
  history: 'Cashier Session History',
  close: 'Close Cashier Session',
};

interface CashierSessionsPageContentProps {
  view?: CashierSessionsView;
}

export function CashierSessionsPageContent({ view = 'all' }: CashierSessionsPageContentProps) {
  const authUser = useAuthStore((state) => state.user);
  const cashierId = authUser?.id ?? '';
  const branchId = authUser?.branch?.id ?? '';
  const isHeadOffice = authUser?.branch?.type === BranchType.HEADOFFICE;
  const scopedBranchId = isHeadOffice ? null : branchId || null;

  const [sessionTypeId, setSessionTypeId] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [sessionIdToClose, setSessionIdToClose] = useState<string | null>(null);
  const [closingBalance, setClosingBalance] = useState('0');
  const { data: sessionTypes, isLoading: isLoadingTypes } = useListSessionTypesQuery();
  const closeMode: 'sender' | 'receiver' | 'delivery' | 'full' =
    authUser?.cashierType === CashierType.FULL
      ? 'full'
      : authUser?.cashierType === CashierType.DELIVERY
        ? 'delivery'
        : authUser?.cashierType === CashierType.TOBEPAID
          ? 'receiver'
          : 'sender';
  const { data: closeSummary } = useGetCurrentActiveSessionSummaryQuery(
    { mode: closeMode },
    { skip: !authUser },
  );
  const list = useCashierSessionList({ view, scopedBranchId, enabled: Boolean(authUser) });
  const [openSession, { isLoading: isOpening }] = useOpenSessionMutation();
  const [closeSession, { isLoading: isClosing }] = useCloseSessionMutation();

  useEffect(() => {
    if (!sessionIdToClose) return;
    const expectedPsw =
      closeMode === 'receiver'
        ? (closeSummary?.totalToBePaidCollectedPsw ?? 0)
        : closeMode === 'delivery'
          ? (closeSummary?.totalDeliveryFeeCollectedPsw ?? 0) +
            (closeSummary?.totalToBePaidCollectedPsw ?? 0)
          : closeMode === 'full'
            ? (closeSummary?.totalFullCashierExpectedPsw ?? 0)
            : (closeSummary?.amountPaidPsw ?? 0);
    setClosingBalance((expectedPsw / 100).toFixed(2));
  }, [closeMode, closeSummary, sessionIdToClose]);

  const handleOpenSession = async () => {
    if (!cashierId || !branchId || !sessionTypeId) {
      toast.error('Cashier, branch and session type are required');
      return;
    }

    try {
      await openSession({
        sessionTypeId,
        startTime: new Date().toISOString(),
        openingBalanceCedis: openingBalance ? Number(openingBalance) : 0,
      }).unwrap();
      toast.success('Session opened');
      setOpeningBalance('');
      setSessionTypeId('');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to open session');
    }
  };

  const handleCloseSession = useCallback(async () => {
    if (!sessionIdToClose) return;
    const closingBalanceCedis = Number(closingBalance);
    if (Number.isNaN(closingBalanceCedis)) {
      toast.error('Invalid balance value');
      return;
    }

    try {
      await closeSession({
        id: sessionIdToClose,
        body: {
          endTime: new Date().toISOString(),
          closingBalanceCedis,
        },
      }).unwrap();
      toast.success('Session closed');
      setSessionIdToClose(null);
      setClosingBalance('0');
    } catch (error) {
      toast.error(getApplicationErrorMessage(error, '') || 'Failed to close session');
    }
  }, [closeSession, closingBalance, sessionIdToClose]);

  const cancelClose = () => {
    setSessionIdToClose(null);
    setClosingBalance('0');
  };

  return (
    <ListPage title={TITLES[view]}>
      {(view === 'all' || view === 'open') && (
        <CashierOpenSessionCard
          sessionTypeId={sessionTypeId}
          onSessionTypeChange={setSessionTypeId}
          openingBalance={openingBalance}
          onOpeningBalanceChange={setOpeningBalance}
          sessionTypes={sessionTypes ?? []}
          loadingSessionTypes={isLoadingTypes}
          submitting={isOpening || isClosing}
          onSubmit={handleOpenSession}
        />
      )}
      <CashierSessionsTable list={list} onCloseSession={setSessionIdToClose} />
      <CloseCashierSessionDialog
        open={Boolean(sessionIdToClose)}
        closingBalance={closingBalance}
        isClosing={isClosing}
        onCancel={cancelClose}
        onConfirm={() => void handleCloseSession()}
      />
    </ListPage>
  );
}
