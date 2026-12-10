import { useMemo, useState } from 'react';

/** From/To dates of an audit report (yyyy-MM-dd) and the `from`/`to` filters the API expects. */
export function useAuditDateRange() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const filters = useMemo(
    () => ({
      from: from ? `${from}T00:00:00.000` : undefined,
      to: to ? `${to}T23:59:59.999` : undefined,
    }),
    [from, to],
  );
  return { from, setFrom, to, setTo, filters, active: Boolean(from || to) };
}
