import {
  useListFleetComplianceIncidentsQuery,
  useListFleetDriverComplianceAlertsQuery,
  useListFleetDriverComplianceRecordsQuery,
  useListFleetShiftRostersQuery,
} from '../api/fleet-transport.api';
import { useFleetDriverPicker } from './use-fleet-driver-picker';
import { useState } from 'react';

/** Alerts for the chosen horizon plus the selected driver's records, incidents and rosters. */
export function useFleetDriverCompliance() {
  const picker = useFleetDriverPicker();
  const { employeeId } = picker;
  const [horizonDays, setHorizonDays] = useState('30');

  const alerts = useListFleetDriverComplianceAlertsQuery({
    horizonDays: Number(horizonDays) || 30,
    limit: 100,
  });
  const records = useListFleetDriverComplianceRecordsQuery({ employeeId }, { skip: !employeeId });
  const incidents = useListFleetComplianceIncidentsQuery(
    { pageSize: 20, filters: { employeeId } },
    { skip: !employeeId },
  );
  const rosters = useListFleetShiftRostersQuery(
    { pageSize: 20, filters: { employeeId } },
    { skip: !employeeId },
  );

  return { picker, horizonDays, setHorizonDays, alerts, records, incidents, rosters };
}
