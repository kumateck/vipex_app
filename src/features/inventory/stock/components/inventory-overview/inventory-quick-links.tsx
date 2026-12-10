import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const LINKS = [
  { to: '/inventory/stock-lots', label: 'Stock lots' },
  { to: '/inventory/stock-reservations', label: 'Stock reservations' },
  { to: '/inventory/stock-reservations/exceptions', label: 'Reservation exceptions' },
  { to: '/inventory/stock-count-sessions', label: 'Stock count sessions' },
  { to: '/inventory/stock-allocation-policy', label: 'Allocation policy' },
  { to: '/inventory/monitoring', label: 'Monitoring' },
  { to: '/inventory/reorder-suggestions', label: 'Reorder suggestions' },
  { to: '/inventory/approval-requests', label: 'Approval requests' },
  { to: '/inventory/replenishment-proposals', label: 'Replenishment proposals' },
  { to: '/inventory/tasks', label: 'Inventory tasks' },
  { to: '/inventory/valuation', label: 'Valuation' },
  { to: '/inventory/audit/journal', label: 'Audit journal' },
  { to: '/inventory/reports/enterprise-kpis', label: 'Enterprise KPIs' },
] as const;

/** The same 13 inventory shortcuts the dashboard header showed before, grouped in one section. */
export function InventoryQuickLinks() {
  return (
    <section
      aria-labelledby="inventory-quick-links"
      className="border-surface-border bg-card rounded-lg border p-card"
    >
      <h2 id="inventory-quick-links" className="mb-3 text-sm font-semibold">
        Inventory areas
      </h2>
      <div className="flex flex-wrap gap-2">
        {LINKS.map((link) => (
          <Button key={link.to} asChild size="sm" variant="outline">
            <Link to={link.to}>{link.label}</Link>
          </Button>
        ))}
      </div>
    </section>
  );
}
