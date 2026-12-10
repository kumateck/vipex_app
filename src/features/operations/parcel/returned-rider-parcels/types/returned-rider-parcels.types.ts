import type { useReturnedRiderParcels } from '../hooks';

/** The rider-returns hook state the table renders. */
export type ReturnedRiderParcelsTableProps = {
  list: ReturnType<typeof useReturnedRiderParcels>;
};
