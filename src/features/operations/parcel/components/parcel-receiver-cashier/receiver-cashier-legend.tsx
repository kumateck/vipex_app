import { PAYMENT_TYPE_LEGEND } from './receiver-cashier-constants';

/** Payment-type dot legend shown in the page header. */
export function ReceiverCashierLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {PAYMENT_TYPE_LEGEND.map((item) => (
        <div key={item.label} className="inline-flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-full ${item.dotClassName}`} />
          <span className="text-muted-foreground text-xs">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
