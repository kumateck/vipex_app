import { useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FilterBar, ListPage } from '@/shared/layout';
import {
  OTP_AUTHORIZATION_WORKFLOW_LABELS,
  type OtpApprovalQueueItem,
  type OtpAuthorizationWorkflow,
} from '@/shared/shipments/receiver-otp-exception';
import { OtpApprovalDialog } from '../../dialogs';
import { useOtpApprovalQueue } from '../../hooks';
import { OtpApprovalTable } from './otp-approval-table';

export function ParcelOtpApprovalsPage() {
  const queue = useOtpApprovalQueue();
  const { isFetching, refetch } = queue.query;
  const { select } = queue;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const refreshRef = useRef<HTMLButtonElement>(null);
  const open = useCallback(
    (parcel: OtpApprovalQueueItem, trigger: HTMLButtonElement) => {
      triggerRef.current = trigger;
      select(parcel);
    },
    [select],
  );

  function restoreFocus(event: Event) {
    event.preventDefault();
    const trigger = triggerRef.current;
    if (!queue.approvalMessage && trigger?.isConnected) trigger.focus();
    else refreshRef.current?.focus();
  }

  return (
    <ListPage
      title="OTP Approvals"
      description="Review parcels waiting for OTP confirmation and authorize pickup when the collector’s identity has been verified."
      actions={
        <Button
          ref={refreshRef}
          variant="outline"
          onClick={() => void refetch()}
          aria-disabled={isFetching}
        >
          Refresh
        </Button>
      }
    >
      {queue.approvalMessage ? (
        <p role="status" className="rounded-md border bg-muted/50 p-3 text-sm">
          {queue.approvalMessage}
        </p>
      ) : null}
      <OtpApprovalTable
        queue={queue}
        onSelect={open}
        toolbar={
          <FilterBar
            filtersInDialog
            search={{
              value: queue.searchInput,
              onChange: (value) => queue.setSearchInput(value.slice(0, 255)),
              onSubmit: () => queue.submitSearch(),
              placeholder: 'Booking or tracking code',
              label: 'Booking or tracking code',
            }}
          >
            <Select
              value={queue.workflow}
              onValueChange={(value) => queue.changeWorkflow(value as OtpAuthorizationWorkflow)}
            >
              <SelectTrigger aria-label="Workflow" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="receiver_cashier">
                  {OTP_AUTHORIZATION_WORKFLOW_LABELS.receiver_cashier}
                </SelectItem>
                <SelectItem value="office_pickup">
                  {OTP_AUTHORIZATION_WORKFLOW_LABELS.office_pickup}
                </SelectItem>
              </SelectContent>
            </Select>
          </FilterBar>
        }
      />
      {queue.selected ? (
        <OtpApprovalDialog
          parcel={queue.selected}
          workflow={queue.workflow}
          onClose={queue.dismiss}
          onApproved={queue.approve}
          onRestoreFocus={restoreFocus}
        />
      ) : null}
    </ListPage>
  );
}
