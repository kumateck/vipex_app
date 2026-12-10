import { Button } from '@/components/ui/button';

/** Selected count, destination lock, Clear Selection and Create Consignment. */
export function ConsignmentSelectionBar(props: {
  selectedCount: number;
  lockedDestinationName: string | null;
  canCreate: boolean;
  isSubmitting: boolean;
  onClear: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
      <div className="space-y-1 text-sm">
        <p className="font-medium">Selected: {props.selectedCount}</p>
        <p className="text-muted-foreground">
          Destination Lock: {props.lockedDestinationName ?? 'Not selected'}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={props.onClear}
          disabled={props.selectedCount === 0 || props.isSubmitting}
        >
          Clear Selection
        </Button>
        <Button onClick={props.onCreate} disabled={!props.canCreate || props.isSubmitting}>
          {props.isSubmitting ? 'Creating...' : 'Create Consignment'}
        </Button>
      </div>
    </div>
  );
}
