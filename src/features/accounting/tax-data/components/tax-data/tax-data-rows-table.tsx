import { memo } from 'react';
import { ClientDataTable } from '@/shared/datatable';
import { useTaxDataColumns, type TaxDataTableMode } from '../../hooks/use-tax-data-columns';
import type { TaxDataRow } from '../../types';

type Props = {
  rows: TaxDataRow[];
  mode: TaxDataTableMode;
  disabled: boolean;
  versions: Map<string, string>;
  onAdd: (rows: TaxDataRow[]) => void;
  onRemove: (id: string) => void;
};

const getRowId = (row: TaxDataRow) => row.parcelId;
const PAGE_SIZES = [20, 50, 100, 500] as const;

/** Tax records (with Add) or the export list (with Remove). Monetary amounts are GHS. */
export const TaxDataRowsTable = memo(function TaxDataRowsTable(props: Props) {
  const columns = useTaxDataColumns(props);
  return (
    <ClientDataTable
      label={
        props.mode === 'records' ? 'Matching parcel tax records' : 'Selected parcel tax export list'
      }
      tableId={props.mode === 'records' ? 'tax-data-records' : 'tax-data-export-list'}
      columns={columns}
      getRowId={getRowId}
      rows={props.rows}
      initialPageSize={50}
      pageSizes={PAGE_SIZES}
      emptyTitle={props.mode === 'records' ? 'No matching tax records' : 'No parcels selected'}
    />
  );
});
