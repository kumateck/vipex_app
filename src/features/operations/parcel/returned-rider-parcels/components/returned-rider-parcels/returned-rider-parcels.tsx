import { ListPage } from '@/shared/layout';
import { useReturnedRiderParcels } from '../../hooks';
import { ReturnedRiderParcelsTable } from './returned-rider-parcels-table';

export function ReturnedRiderParcels() {
  const list = useReturnedRiderParcels();
  return (
    <ListPage
      title="Rider Returns"
      description="Parcels brought back by riders. Review each return and either make it available for office pickup or redispatch it to a rider."
    >
      <ReturnedRiderParcelsTable list={list} />
    </ListPage>
  );
}
