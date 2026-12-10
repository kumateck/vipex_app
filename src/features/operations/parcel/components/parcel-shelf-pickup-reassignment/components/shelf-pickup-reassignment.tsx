import { ListPage } from '@/shared/layout';
import { useShelfPickupReassignment } from '../hooks';
import { ShelfPickupReassignmentForm } from './shelf-pickup-reassignment-form';
import { ShelfPickupReassignmentTable } from './shelf-pickup-reassignment-table';

export function ShelfPickupReassignment() {
  const state = useShelfPickupReassignment();
  return (
    <ListPage
      title="Reassign Shelf Pickup"
      description="Find an assigned parcel awaiting pickup and change its shelf picker."
    >
      <ShelfPickupReassignmentTable state={state} />
      {state.selected ? (
        <ShelfPickupReassignmentForm
          key={state.selected.id}
          parcel={state.selected}
          scope={state.scope}
          onDone={state.close}
        />
      ) : null}
    </ListPage>
  );
}
