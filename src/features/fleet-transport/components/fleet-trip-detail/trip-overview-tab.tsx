import { memo } from 'react';
import { tableDateTime } from '@/shared/datatable';
import type { FleetTrip } from '../../api/fleet-transport.api';
import { NO_ROUTE } from '../../hooks/use-fleet-trip-detail';
import { statusOf, TRIP_STATUS } from '../../utils/fleet-labels';
import { FleetFieldGrid, FleetPicker, type FleetPickerOption } from '../fleet-shared';

interface Props {
  trip: FleetTrip;
  routeOptions: readonly FleetPickerOption[];
  assigningRoute: boolean;
  onAssignRoute: (value: string) => void;
}

/** Trip fields, route plan assignment and planned/actual timeline. */
export const TripOverviewTab = memo(function TripOverviewTab({
  trip,
  routeOptions,
  assigningRoute,
  onAssignRoute,
}: Props) {
  return (
    <div className="space-y-layout">
      <FleetFieldGrid
        fields={[
          { label: 'Trip no.', value: trip.tripNo },
          { label: 'Status', value: statusOf(TRIP_STATUS, trip.status).label },
          { label: 'Vehicle', value: trip.vehiclePlateNumber ?? trip.vehicleId },
          { label: 'Driver', value: trip.driverEmployeeName ?? trip.driverEmployeeId },
          { label: 'Route plan', value: trip.routePlanName },
          { label: 'Start odometer', value: trip.startOdometerKm },
          { label: 'End odometer', value: trip.endOdometerKm },
        ]}
      />
      <div className="max-w-sm space-y-1">
        <p className="text-muted-foreground text-xs">Assign route plan</p>
        <fieldset disabled={assigningRoute}>
          <FleetPicker
            label="Route plan"
            placeholder="Assign route plan"
            className="w-full"
            value={trip.routePlanId ?? NO_ROUTE}
            onChange={onAssignRoute}
            options={[{ value: NO_ROUTE, label: 'No route plan' }, ...routeOptions]}
          />
        </fieldset>
      </div>
      <FleetFieldGrid
        fields={[
          { label: 'Planned start', value: tableDateTime(trip.plannedStartAt) },
          { label: 'Started at', value: tableDateTime(trip.startedAt) },
          { label: 'Planned end', value: tableDateTime(trip.plannedEndAt) },
          { label: 'Ended at', value: tableDateTime(trip.endedAt) },
        ]}
      />
    </div>
  );
});
