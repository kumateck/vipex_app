import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ClientDataTable } from '@/shared/datatable';
import { FilterBar, FilterSelect, ListPage, SectionTabs, SummaryStrip } from '@/shared/layout';
import type { FleetTripLoadMatch } from '../../api/fleet-transport.api';
import { useFleetLoadMatching } from '../../hooks/use-fleet-load-matching';
import { FleetPicker, FleetTableHeading } from '../fleet-shared';
import {
  candidateColumns,
  LOAD_STATUS_OPTIONS,
  matchColumns,
  type LoadCandidate,
} from './load-matching-columns';

const candidateId = (row: LoadCandidate) => row.parcelId;
const matchId = (row: FleetTripLoadMatch) => row.id;

/** Load matching for a trip: candidate parcels and the trip's load rows with status steps. */
export function FleetDispatchLoadMatchingPage() {
  const lm = useFleetLoadMatching();
  const { tripId, mark, updating } = lm;
  const candidateCols = useMemo(() => candidateColumns(tripId), [tripId]);
  const matchCols = useMemo(() => matchColumns(updating, mark), [updating, mark]);

  return (
    <ListPage
      title="Load matching"
      description="Match parcels to a trip and move each load through loaded and unloaded."
      actions={
        <>
          <Button asChild size="sm" variant="outline">
            <Link to="/fleet-transport/dispatch/load-matching/audit">Load audit trail</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/fleet-transport/dispatch/load-matching/new">Assign load</Link>
          </Button>
        </>
      }
      aboveTable={
        <div className="space-y-3">
          <FilterBar>
            <FleetPicker
              label="Trip"
              placeholder="Select trip"
              value={tripId}
              onChange={lm.setTripId}
              options={lm.tripOptions}
            />
          </FilterBar>
          <SummaryStrip
            items={[
              { label: 'Assigned', value: lm.summary.assigned },
              {
                label: 'Loaded / Unloaded',
                value: `${lm.summary.loaded} / ${lm.summary.unloaded}`,
              },
            ]}
          />
        </div>
      }
    >
      <SectionTabs
        label="Load matching sections"
        tabs={[
          {
            value: 'candidate-queue',
            label: 'Candidate queue',
            content: (
              <ClientDataTable
                label="Candidate queue"
                tableId="fleet-load-candidates"
                columns={candidateCols}
                getRowId={candidateId}
                rows={tripId ? lm.candidates.data?.data : undefined}
                loading={lm.candidates.isLoading}
                error={lm.candidates.error ? 'Candidates could not be loaded.' : null}
                onRetry={lm.candidates.refetch}
                emptyTitle={
                  tripId ? 'No candidates found for this trip' : 'Select a trip to load candidates'
                }
                toolbar={
                  <FilterBar
                    search={
                      tripId
                        ? {
                            value: lm.search,
                            onChange: lm.setSearch,
                            placeholder: 'Search by booking/tracking',
                          }
                        : undefined
                    }
                  >
                    <FleetTableHeading title="Candidate queue" />
                  </FilterBar>
                }
              />
            ),
          },
          {
            value: 'trip-load-rows',
            label: 'Trip load rows',
            content: (
              <ClientDataTable
                label="Trip load rows"
                tableId="fleet-load-matches"
                columns={matchCols}
                getRowId={matchId}
                rows={tripId ? lm.visibleMatches : undefined}
                loading={lm.matchesQuery.isLoading}
                error={lm.matchesQuery.error ? 'Load rows could not be loaded.' : null}
                onRetry={lm.matchesQuery.refetch}
                emptyTitle={
                  tripId ? 'No load rows for selected filter' : 'Select a trip to view load rows'
                }
                toolbar={
                  <FilterBar>
                    <FleetTableHeading title="Trip load rows" />
                    <FilterSelect
                      label="Status"
                      allLabel="All statuses"
                      value={lm.status}
                      onChange={lm.setStatus}
                      options={LOAD_STATUS_OPTIONS}
                    />
                  </FilterBar>
                }
              />
            ),
          },
        ]}
      />
    </ListPage>
  );
}
