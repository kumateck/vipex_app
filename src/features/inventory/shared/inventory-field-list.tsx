import { memo, type ReactNode } from 'react';

export interface InventoryField {
  label: string;
  value: ReactNode;
}

/** Read-only label/value grid for record facts on detail and form pages. */
export const InventoryFieldList = memo(function InventoryFieldList({
  items,
  columns = 2,
}: {
  items: readonly InventoryField[];
  columns?: 2 | 3;
}) {
  return (
    <dl
      className={
        columns === 3
          ? 'grid gap-x-6 gap-y-3 text-sm md:grid-cols-2 lg:grid-cols-3'
          : 'grid gap-x-6 gap-y-3 text-sm md:grid-cols-2'
      }
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-muted-foreground text-xs">{item.label}</dt>
          <dd className="break-words">{item.value ?? '-'}</dd>
        </div>
      ))}
    </dl>
  );
});
