import { memo, type ReactNode } from 'react';

export interface FleetField {
  label: string;
  value: ReactNode;
}

/** Read-only label/value grid for fleet detail pages; empty values show "-". */
export const FleetFieldGrid = memo(function FleetFieldGrid({
  fields,
}: {
  fields: readonly FleetField[];
}) {
  return (
    <dl className="border-surface-border bg-card grid gap-x-6 gap-y-3 rounded-lg border p-card sm:grid-cols-2 lg:grid-cols-3">
      {fields.map((field) => (
        <div key={field.label} className="space-y-0.5">
          <dt className="text-muted-foreground text-xs">{field.label}</dt>
          <dd className="text-sm font-medium">
            {field.value === null || field.value === undefined || field.value === ''
              ? '-'
              : field.value}
          </dd>
        </div>
      ))}
    </dl>
  );
});
