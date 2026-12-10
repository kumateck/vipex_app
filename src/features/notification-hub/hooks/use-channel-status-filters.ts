import { useCallback, useMemo, useState } from 'react';
import { useServerTable } from '@/shared/datatable';
import { ALL } from '@/shared/layout';

/** Channel and active-status filters shared by the templates and providers lists. */
export function useChannelStatusFilters() {
  const [channel, setChannel] = useState(ALL);
  const [active, setActive] = useState(ALL);
  const filters = useMemo(
    () => ({
      channel: channel === ALL ? undefined : channel,
      isActive: active === ALL ? undefined : active === 'true',
    }),
    [active, channel],
  );
  const table = useServerTable({ filters });
  const { setSearch } = table;
  const reset = useCallback(() => {
    setSearch('');
    setChannel(ALL);
    setActive(ALL);
  }, [setSearch]);
  return {
    table,
    channel,
    setChannel,
    active,
    setActive,
    filtered: table.search.trim() !== '' || channel !== ALL || active !== ALL,
    reset,
  };
}
