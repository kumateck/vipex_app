import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { cn } from '@/lib/utils';
import { ALL_VALUE } from './processed-consignment-utils';
import type { useProcessedConsignmentFilters } from './use-processed-consignment-filters';

type Filters = ReturnType<typeof useProcessedConsignmentFilters>;

/** Agency (head office), destination and destination-location filters with Load Data. */
export function ProcessedConsignmentFilters({
  filters,
  onLoad,
}: {
  filters: Filters;
  onLoad: () => void;
}) {
  const disallowedDestinationId = filters.appliedSourceId ?? null;
  return (
    <div
      className={cn(
        'grid gap-3 rounded-md border p-3',
        filters.isHeadOffice ? 'md:grid-cols-3' : 'md:grid-cols-2',
      )}
    >
      {filters.isHeadOffice ? (
        <div className="space-y-2">
          <Label htmlFor="processed-consignment-branch-filter">Agency Filter</Label>
          <Select value={filters.branchFilter} onValueChange={filters.onBranchChange}>
            <SelectTrigger id="processed-consignment-branch-filter">
              <SelectValue placeholder="All agencies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All agencies</SelectItem>
              {filters.agencyBranchOptions.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="processed-consignment-destination-filter">Destination Filter</Label>
        <Select value={filters.destinationFilter} onValueChange={filters.onDestinationChange}>
          <SelectTrigger id="processed-consignment-destination-filter">
            <SelectValue placeholder="All destinations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>All destinations</SelectItem>
            {filters.agencyBranchOptions.map((branch) => (
              <SelectItem
                key={branch.id}
                value={branch.id}
                disabled={Boolean(disallowedDestinationId) && branch.id === disallowedDestinationId}
              >
                {branch.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="processed-consignment-destination-location-filter">
          Destination Location Filter
        </Label>
        <Select value={filters.locationFilter} onValueChange={filters.onLocationChange}>
          <SelectTrigger
            id="processed-consignment-destination-location-filter"
            disabled={!filters.appliedDestinationId}
          >
            <SelectValue placeholder="All destination locations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_VALUE}>All destination locations</SelectItem>
            {filters.locationOptions.map((location) => (
              <SelectItem key={location.id} value={location.id}>
                {location.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end">
        <Button onClick={onLoad} className="w-full md:w-auto">
          Load Data
        </Button>
      </div>
    </div>
  );
}
