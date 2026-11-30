import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { SearchableSelect } from '@/components/ui/searchable-select';
import type { PickupQueueCard } from '../../api/parcel.api';
import { useQueueBoardActions } from '../../hooks/use-queue-board-actions';

export function QueueBoardCardActions({
  card,
  onSaved,
  onSecondReceiver,
}: {
  card: PickupQueueCard;
  onSaved: () => void;
  onSecondReceiver?: () => void;
}) {
  const state = useQueueBoardActions(card, onSaved);
  return (
    <div className="space-y-2">
      {card.holdComment ? (
        <p className="font-semibold text-destructive">On hold · {card.holdComment}</p>
      ) : null}
      {!state.mode ? (
        <div className="flex flex-wrap gap-2">
          {state.canAssign ? (
            <Button size="sm" variant="outline" onClick={() => state.setMode('shelf')}>
              Update shelf picker
            </Button>
          ) : null}
          {onSecondReceiver ? (
            <Button size="sm" variant="outline" onClick={onSecondReceiver}>
              Add or change second receiver
            </Button>
          ) : null}
          {state.canHold ? (
            <Button
              size="sm"
              variant="outline"
              disabled={state.busy}
              onClick={() =>
                card.holdComment ? void state.updateHold(null) : state.setMode('hold')
              }
            >
              {card.holdComment ? 'Resume ticket' : 'Place on hold'}
            </Button>
          ) : null}
        </div>
      ) : null}
      {state.mode === 'shelf' ? (
        <>
          <SearchableSelect
            value={state.staffId}
            onValueChange={state.setStaffId}
            placeholder="Select shelf picker"
            options={state.staff.map((staff) => ({ value: staff.id, label: staff.fullname }))}
          />
          <Button
            size="sm"
            disabled={!state.staffId || state.busy}
            onClick={() => void state.updateShelfPicker()}
          >
            Save shelf picker
          </Button>
        </>
      ) : null}
      {state.mode === 'hold' ? (
        <>
          <Textarea
            aria-label="Hold comment"
            placeholder="Why is this ticket on hold?"
            maxLength={500}
            value={state.comment}
            onChange={(event) => state.setComment(event.target.value)}
          />
          <Button
            size="sm"
            disabled={!state.comment.trim() || state.busy}
            onClick={() => void state.updateHold(state.comment.trim())}
          >
            Hold ticket
          </Button>
        </>
      ) : null}
      {state.mode ? (
        <Button size="sm" variant="ghost" onClick={() => state.setMode(null)}>
          Cancel
        </Button>
      ) : null}
    </div>
  );
}
