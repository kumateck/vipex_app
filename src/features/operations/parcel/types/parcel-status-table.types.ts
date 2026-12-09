import type { ParcelSearchRow } from '../api/parcel.api';
import type { PaginationMeta, PaginationRequestDto } from '@/server/types/pagination.types';
import type { PaymentType } from '../components/parcel-status/payment-type-filter';

export type ParcelStatusTableProps = {
  rows: ParcelSearchRow[];
  loading: boolean;
  isSaving: boolean;
  companyId: string | null;
  branchId: string | null;
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: () => void;
  includeSavedOutcomes: boolean;
  onIncludeSavedOutcomesChange: (value: boolean) => void;
  onResendNotification: (parcel: ParcelSearchRow) => void;
  selectedIds: ReadonlySet<string>;
  selectedRows: ParcelSearchRow[];
  eligibleCount: number;
  onToggleSelection: (id: string, checked: boolean) => void;
  onTogglePage: (checked: boolean) => void;
  onOpenBulk: () => void;
  onCallOutcome: (parcel: ParcelSearchRow) => void;
  meta: PaginationMeta;
  onRequestChange: (request: PaginationRequestDto) => void;
  paymentType: PaymentType;
  onPaymentTypeChange: (value: PaymentType) => void;
};
