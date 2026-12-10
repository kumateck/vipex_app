import { formatDateTime } from '@/lib/date';
import { InventoryFieldList } from '../../../shared';
import { stockRequestTypeLabelByValue } from '../../constants/stock-options';

type StockRequestFields = {
  requestType: number;
  requesterLocationId: string;
  requestedToLocationId?: string | null;
  createdAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
  notes?: string | null;
};

type StockRequestFieldListProps = {
  request: StockRequestFields;
  locationNameById: Map<string, string>;
  /** Adds the approval and rejection fields shown on the full detail page. */
  showDecision?: boolean;
};

const dateOrDash = (value?: string | null) => (value ? formatDateTime(value) : '-');

/** Read-only header fields shared by the stock request detail, issue and acknowledge screens. */
export function StockRequestFieldList({
  request,
  locationNameById,
  showDecision = false,
}: StockRequestFieldListProps) {
  const items = [
    {
      label: 'Request type',
      value: stockRequestTypeLabelByValue.get(request.requestType) ?? String(request.requestType),
    },
    {
      label: 'Requester location',
      value: locationNameById.get(request.requesterLocationId) ?? request.requesterLocationId,
    },
    {
      label: 'Requested to',
      value: request.requestedToLocationId
        ? (locationNameById.get(request.requestedToLocationId) ?? request.requestedToLocationId)
        : '-',
    },
    { label: 'Requested on', value: dateOrDash(request.createdAt) },
    ...(showDecision
      ? [
          { label: 'Approved on', value: dateOrDash(request.approvedAt) },
          { label: 'Rejected on', value: dateOrDash(request.rejectedAt) },
          { label: 'Rejection reason', value: request.rejectionReason ?? '-' },
        ]
      : []),
    { label: 'Notes', value: request.notes ?? '-' },
  ];
  return <InventoryFieldList columns={3} items={items} />;
}
