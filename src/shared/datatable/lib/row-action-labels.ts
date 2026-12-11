import { Children, isValidElement, type ReactNode } from 'react';
import { RowActionsCell, RowActionsMenu, type RowMenuAction } from '../components/row-actions-menu';

type MenuProps = { actions?: RowMenuAction[]; children?: ReactNode };

/**
 * Labels a row's ⋮ menu offers (visible actions plus ready-made items with a `label` prop), read
 * from the cell's element tree without opening the menu. For tests and static checks.
 */
export function rowActionLabels(node: ReactNode): string[] {
  const labels: string[] = [];
  const visit = (value: ReactNode) => {
    for (const child of Children.toArray(value)) {
      if (!isValidElement<MenuProps>(child)) continue;
      if (child.type === RowActionsCell || child.type === RowActionsMenu) {
        for (const item of Children.toArray(child.props.children)) {
          const label = isValidElement<{ label?: unknown }>(item) ? item.props.label : undefined;
          if (typeof label === 'string') labels.push(label);
        }
        for (const action of child.props.actions ?? []) {
          if (!action.hidden && typeof action.label === 'string') labels.push(action.label);
        }
      } else {
        visit(child.props.children);
      }
    }
  };
  visit(node);
  return labels;
}
