import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select-searchable';
import { NO_SUPPLIER } from '../../hooks/use-procurement-demands-list';

/** Shown in the table toolbar while open demands are selected. */
export function DemandsBulkActions({
  count,
  suppliers,
  supplierId,
  onSupplierChange,
  onConvert,
  onClear,
  converting,
}: {
  count: number;
  suppliers: ReadonlyArray<{ id: string; name: string }>;
  supplierId: string;
  onSupplierChange: (value: string) => void;
  onConvert: () => void;
  onClear: () => void;
  converting: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium">{count} selected</span>
      <Select value={supplierId} onValueChange={onSupplierChange}>
        <SelectTrigger aria-label="Supplier for the purchase requests" className="w-56">
          <SelectValue placeholder="Optional supplier for conversion" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_SUPPLIER}>No supplier</SelectItem>
          {suppliers.map((supplier) => (
            <SelectItem key={supplier.id} value={supplier.id}>
              {supplier.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button size="sm" onClick={onConvert} disabled={converting}>
        Convert {count} to purchase requests
      </Button>
      <Button size="sm" variant="ghost" onClick={onClear} disabled={converting}>
        Clear selection
      </Button>
    </div>
  );
}
