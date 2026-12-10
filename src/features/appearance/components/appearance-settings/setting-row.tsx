import type { ReactNode } from 'react';

/** One setting: label and hint on the left, control on the right (stacked on narrow screens). */
export function SettingRow({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="border-border flex flex-col gap-2 border-b py-2.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="block font-medium">
            {label}
          </label>
        ) : (
          <span className="block font-medium">{label}</span>
        )}
        {hint ? <span className="text-muted-foreground mt-0.5 block text-xs">{hint}</span> : null}
      </div>
      <div className="text-muted-foreground flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

/** A bordered group of setting rows. */
export function SettingsCard({ children }: { children: ReactNode }) {
  return (
    <div className="border-surface-border bg-card mb-3 rounded-lg border px-card">{children}</div>
  );
}

export function SettingsSectionTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mt-5 mb-2.5 font-semibold">
      {children}
    </h2>
  );
}
