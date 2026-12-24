import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { useReportFilters } from './use-report-filters';
import { REPORT_FILTER_FIELDS } from '../utils/report-filter-fields';
import { deliveryOptionsForBranch } from '../utils/delivery-options';
import { ReportFilterControl } from '../components/reports-center/report-filter-control';

const options = {
  branches: [
    { id: 'east', name: 'East' },
    { id: 'west', name: 'West' },
  ],
  riders: [{ id: 'r', name: 'Rider One', branchId: 'east' }],
  deliveryCashiers: [{ id: 'c', name: 'Cashier One', branchId: 'west' }],
  employees: [],
  departments: [],
  customers: [],
  payrollCycles: [],
};
const key = 'delivery-performance';

describe('Delivery Performance filters', () => {
  test('narrows each list to its branch without changing loaded labels', () => {
    const east = deliveryOptionsForBranch(options, 'east');
    expect(east.riders).toEqual(options.riders);
    expect(east.deliveryCashiers).toEqual([]);
    const west = deliveryOptionsForBranch(options, 'west');
    expect(west.riders).toEqual([]);
    expect(west.deliveryCashiers).toEqual(options.deliveryCashiers);
    expect(deliveryOptionsForBranch(options, null)).toBe(options);
  });

  test('renders independent selectors, applies both and clears pending choices on destination change', () => {
    function Controls() {
      const filters = useReportFilters(key, [key]);
      if (!filters.applied && !filters.draft.riderUserId) {
        filters.setFilter('riderUserId', 'r');
        filters.setFilter('deliveryCashierUserId', 'c');
      } else if (!filters.applied) {
        filters.load();
      } else if (!filters.draft.branchId) {
        filters.setFilter('branchId', 'east');
      } else {
        expect(filters.applied).toMatchObject({ riderUserId: 'r', deliveryCashierUserId: 'c' });
        expect(filters.draft).toMatchObject({
          branchId: 'east',
          riderUserId: null,
          deliveryCashierUserId: null,
        });
        expect(filters.hasPendingChanges).toBe(true);
      }
      return (
        <>
          {REPORT_FILTER_FIELDS[key].map((field) =>
            field.kind === 'dateRange' ? null : (
              <ReportFilterControl
                key={field.kind}
                field={field}
                values={filters.values}
                setFilter={filters.setFilter}
                options={options}
              />
            ),
          )}
        </>
      );
    }
    const html = renderToStaticMarkup(<Controls />);
    expect(html).toContain('aria-label="Rider"');
    expect(html).toContain('aria-label="Delivery cashier"');
    expect(html).toContain('aria-label="Destination branch"');
  });
});
