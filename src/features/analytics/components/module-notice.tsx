import { memo } from 'react';

/** Explains why a module shows no figures (missing report permission, no source yet). */
export const ModuleNotice = memo(function ModuleNotice({ children }: { children: string }) {
  return (
    <p role="note" className="text-muted-foreground rounded-md border border-dashed p-4 text-sm">
      {children}
    </p>
  );
});

export const NO_PARCEL_REPORT = 'Parcel figures need the parcel status summary report permission.';
export const NO_CASH_REPORT = 'Cash figures need the cashier revenue report permission.';
