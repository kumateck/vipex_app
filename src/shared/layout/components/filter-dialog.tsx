import { useState, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export interface FilterDialogProps {
  /**
   * The filter controls. Pass a function to close the dialog from inside, for example after a
   * filter form's Apply: `{({ close }) => <MyFilters onApply={(f) => { apply(f); close(); }} />}`.
   */
  children: ReactNode | ((dialog: { close: () => void }) => ReactNode);
  /** Number of filters in use, shown on the button ("Filters · 2"). */
  activeCount?: number;
  title?: string;
  description?: string;
  /** Clears every filter; shown in the dialog footer when filters are in use. */
  onReset?: () => void;
}

/**
 * Filters behind a button, so a list page keeps its height for rows. Controls that apply as they
 * change take effect straight away; filter forms with their own Apply button close the dialog
 * through `close`. See docs/PAGE_LAYOUTS.md#filters.
 */
export function FilterDialog({
  children,
  activeCount = 0,
  title = 'Filters',
  description = 'Narrow the list. Filters stay set until you reset them.',
  onReset,
}: FilterDialogProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" aria-label={filterLabel(activeCount)}>
          <SlidersHorizontal aria-hidden="true" />
          Filters
          {activeCount > 0 ? (
            <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-xs tabular-nums">
              {activeCount}
            </span>
          ) : null}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[60svh] flex-col gap-4 overflow-y-auto py-1 [&_[role=search]]:flex-col [&_[role=search]]:items-stretch">
          {typeof children === 'function' ? children({ close }) : children}
        </div>
        <DialogFooter>
          {onReset && activeCount > 0 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onReset();
                close();
              }}
            >
              Reset filters
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={close}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function filterLabel(count: number) {
  if (count === 0) return 'Filters';
  return `Filters, ${count} in use`;
}
