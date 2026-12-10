import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ClientDataTable, tableDateTime } from '@/shared/datatable';
import { FormSection, SummaryStrip } from '@/shared/layout';
import type { FleetTripStatusUpdate, FleetTripTelemetryPoint } from '../../api/fleet-transport.api';
import type { FleetTripDetailState } from '../../hooks/use-fleet-trip-detail';
import type { FleetTripRecordsState } from '../../hooks/use-fleet-trip-records';
import { OVERSPEED_KPH, TRIP_UPDATE_OPTIONS } from '../../utils/fleet-trip-records';
import { FleetPicker, FleetTableHeading } from '../fleet-shared';
import { STATUS_UPDATE_COLUMNS, TELEMETRY_COLUMNS } from './trip-detail-columns';

const statusId = (row: FleetTripStatusUpdate) => row.id;
const pointId = (row: FleetTripTelemetryPoint) => row.id;

interface Props {
  detail: Pick<FleetTripDetailState, 'statuses' | 'telemetry' | 'live' | 'inProgress'>;
  records: FleetTripRecordsState;
}

/** Latest telemetry flags, status/telemetry entry and the latest six of each. */
export const TripLiveTab = memo(function TripLiveTab({ detail, records }: Props) {
  const { live, statuses, telemetry, inProgress } = detail;
  const { status, setStatus, point, setPoint } = records;
  const setPointField = (key: keyof typeof point) => (e: { target: { value: string } }) =>
    setPoint((current) => ({ ...current, [key]: e.target.value }));
  const speed = live.latest?.speedKph;

  return (
    <div className="space-y-layout">
      <SummaryStrip
        items={[
          {
            label: 'Latest telemetry',
            value: live.latest ? tableDateTime(live.latest.sampledAt) : 'No telemetry yet',
          },
          { label: 'Speed', value: typeof speed === 'number' ? `${speed} km/h` : '-' },
          {
            label: 'Overspeed',
            value: live.overspeed ? `Yes (> ${OVERSPEED_KPH} km/h)` : 'No',
            tone: live.overspeed ? 'danger' : undefined,
          },
          {
            label: 'Possible idle',
            value: live.idle ? 'Yes' : 'No',
            tone: live.idle ? 'warning' : undefined,
          },
        ]}
      />
      <FormSection
        title="Record trip status"
        columns={3}
        actions={
          <Button
            variant="outline"
            disabled={!inProgress || records.savingStatus}
            onClick={records.recordTripStatus}
          >
            Record trip status
          </Button>
        }
      >
        <FleetPicker
          label="Status type"
          placeholder="Status type"
          className="w-full"
          value={status.statusType}
          onChange={(value) => setStatus((current) => ({ ...current, statusType: value }))}
          options={TRIP_UPDATE_OPTIONS}
        />
        <Input
          aria-label="Status location"
          placeholder="Status location"
          value={status.locationLabel}
          onChange={(e) => setStatus((current) => ({ ...current, locationLabel: e.target.value }))}
        />
        <Input
          aria-label="Status note"
          placeholder="Status note"
          value={status.note}
          onChange={(e) => setStatus((current) => ({ ...current, note: e.target.value }))}
        />
      </FormSection>
      <FormSection
        title="Record telemetry"
        columns={2}
        actions={
          <Button
            variant="outline"
            disabled={!inProgress || records.savingPoint}
            onClick={records.recordPoint}
          >
            Record telemetry
          </Button>
        }
      >
        <Input
          aria-label="Latitude"
          placeholder="Latitude"
          type="number"
          value={point.latitude}
          onChange={setPointField('latitude')}
        />
        <Input
          aria-label="Longitude"
          placeholder="Longitude"
          type="number"
          value={point.longitude}
          onChange={setPointField('longitude')}
        />
        <Input
          aria-label="Speed (km/h)"
          placeholder="Speed (km/h)"
          type="number"
          min={0}
          value={point.speedKph}
          onChange={setPointField('speedKph')}
        />
        <Input
          aria-label="Source or note"
          placeholder="Source/note"
          value={point.note}
          onChange={setPointField('note')}
        />
      </FormSection>
      <ClientDataTable
        label="Latest status updates"
        toolbar={<FleetTableHeading title="Latest status updates" />}
        tableId="fleet-trip-status-updates"
        columns={STATUS_UPDATE_COLUMNS}
        getRowId={statusId}
        rows={statuses.data?.slice(0, 6)}
        loading={statuses.isLoading}
        error={statuses.error ? 'Status updates could not be loaded.' : null}
        onRetry={statuses.refetch}
        emptyTitle="No status updates yet"
      />
      <ClientDataTable
        label="Latest telemetry points"
        toolbar={<FleetTableHeading title="Latest telemetry points" />}
        tableId="fleet-trip-telemetry"
        columns={TELEMETRY_COLUMNS}
        getRowId={pointId}
        rows={telemetry.data?.slice(0, 6)}
        loading={telemetry.isLoading}
        error={telemetry.error ? 'Telemetry could not be loaded.' : null}
        onRetry={telemetry.refetch}
        emptyTitle="No telemetry yet"
      />
    </div>
  );
});
