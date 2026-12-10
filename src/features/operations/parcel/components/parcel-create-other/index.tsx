import { ParcelCreateForm } from '../parcel-create-form';

export function ParcelCreateOtherPage() {
  return (
    <div className="max-w-full">
      <div className="pb-6">
        <div className="w-full p-4">
          <ParcelCreateForm nonIndividualSender />
        </div>
      </div>
    </div>
  );
}
