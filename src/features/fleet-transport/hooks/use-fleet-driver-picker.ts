import { useMemo, useState } from 'react';
import { useListFleetDriverOptionsQuery } from '../api/fleet-transport.api';

/** Selected driver and the driver options ("staff no. - name") for the driver history pages. */
export function useFleetDriverPicker() {
  const [employeeId, setEmployeeId] = useState('');
  const { data: drivers = [] } = useListFleetDriverOptionsQuery();
  const options = useMemo(
    () =>
      drivers.map((driver) => ({
        value: driver.id,
        label: `${driver.employeeNumber} - ${driver.displayName}`,
      })),
    [drivers],
  );
  return { employeeId, setEmployeeId, options };
}
