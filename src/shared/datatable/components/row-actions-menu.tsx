import { memo, type ReactNode } from 'react';
import { EllipsisVertical } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export type RowMenuAction = {
  label: ReactNode;
  /** Runs on choose. Give either this or `href`. */
  onSelect?: () => void;
  /** In-app link opened on choose. */
  href?: string;
  disabled?: boolean;
  /** Red text, for reject / delete / cancel style actions. */
  destructive?: boolean;
  /** Left out of the menu (for actions the row or user cannot take). */
  hidden?: boolean;
};

export type RowActionsMenuProps = {
  actions?: RowMenuAction[];
  /** Ready-made menu items, such as `ViewParcelDetailsMenuItem`. Rendered before `actions`. */
  children?: ReactNode;
  /** Accessible name of the ⋮ button, e.g. "Parcel actions". */
  label?: string;
  disabled?: boolean;
};

/** The ⋮ menu that holds a table row's secondary actions. Renders nothing when it has none. */
export const RowActionsMenu = memo(function RowActionsMenu({
  actions = [],
  children,
  label = 'Row actions',
  disabled,
}: RowActionsMenuProps) {
  const shown = actions.filter((action) => !action.hidden);
  if (!shown.length && !children) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label={label} disabled={disabled}>
          <EllipsisVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {children}
        {shown.map((action, index) => (
          <DropdownMenuItem
            key={typeof action.label === 'string' ? action.label : index}
            disabled={action.disabled}
            variant={action.destructive ? 'destructive' : 'default'}
            onClick={action.onSelect}
            asChild={Boolean(action.href)}
          >
            {action.href ? <Link to={action.href}>{action.label}</Link> : action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
});

/**
 * A row's action cell: the main action as a button (optional), then the ⋮ menu with the rest.
 * Clicks inside never open the row.
 */
export function RowActionsCell({
  primary,
  ...menu
}: RowActionsMenuProps & { primary?: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2" data-row-click="ignore">
      {primary}
      <RowActionsMenu {...menu} />
    </div>
  );
}
