import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { LeaveCalendarControlsCard } from './leave-calendar-controls-card';
import { LeaveCalendarGridCard } from './leave-calendar-grid-card';
import { LeaveSwapDialog } from './leave-swap-dialog';
import { LeaveSwapsCard } from './leave-swaps-card';
import { useLeaveCalendar } from './use-leave-calendar';

/** Leave calendar report: create leave, review the two-week grid, and request or decide swaps. */
export function LeaveCalendarPage() {
  const c = useLeaveCalendar();

  return (
    <PageShell>
      <PageHeader
        title="Leave Calendar"
        description="Two-week leave calendar by employee, with leave requests and leave swaps."
      />
      {c.calendarError ? (
        <PageError
          title="The leave calendar could not be loaded"
          error={c.calendarError}
          onRetry={c.retryCalendar}
        />
      ) : null}
      <div className="space-y-4">
        <LeaveCalendarControlsCard
          anchorDate={c.anchorDate}
          onAnchorDateChange={c.setAnchorDate}
          employeeId={c.employeeId}
          onEmployeeIdChange={c.setEmployeeId}
          leaveTypeId={c.leaveTypeId}
          onLeaveTypeIdChange={c.setLeaveTypeId}
          selectionMode={c.selectionMode}
          onSelectionModeChange={c.setSelectionMode}
          dateFrom={c.dateFrom}
          onDateFromChange={c.setDateFrom}
          dateTo={c.dateTo}
          onDateToChange={c.setDateTo}
          weekStartDate={c.weekStartDate}
          onWeekStartDateChange={c.setWeekStartDate}
          weekCount={c.weekCount}
          onWeekCountChange={c.setWeekCount}
          employeeOptions={c.employeeOptions}
          leaveTypeOptions={c.leaveTypeOptions}
          canCreateLeave={c.canCreateLeave}
          onCreateLeave={() => {
            void c.handleCreateLeave();
          }}
        />

        <LeaveCalendarGridCard
          dayHeaders={c.dayHeaders}
          anchorDate={c.anchorDate}
          employees={c.employees}
          leavesByEmployee={c.leavesByEmployee}
          isCalendarFetching={c.isCalendarFetching}
          onLeaveClick={c.handleLeaveClick}
        />

        <LeaveSwapsCard
          swaps={c.swaps}
          currentEmployeeId={c.currentEmployeeId}
          permissions={c.permissions}
          isConfirmingSwap={c.isConfirmingSwap}
          isApprovingSwap={c.isApprovingSwap}
          isRejectingSwap={c.isRejectingSwap}
          onConfirmSwap={c.handleConfirmSwap}
          onApproveSwap={c.handleApproveSwap}
          onRejectSwap={c.handleRejectSwap}
        />

        <LeaveSwapDialog
          open={c.swapDialogOpen}
          onOpenChange={c.setSwapDialogOpen}
          sourceLeaveId={c.sourceLeaveId}
          onSourceLeaveIdChange={c.setSourceLeaveId}
          targetLeaveId={c.targetLeaveId}
          onTargetLeaveIdChange={c.setTargetLeaveId}
          leaves={c.leaves}
          selectableSwapTargets={c.selectableSwapTargets}
          isCreatingSwap={c.isCreatingSwap}
          onRequestSwap={c.handleRequestSwap}
        />
      </div>
    </PageShell>
  );
}
