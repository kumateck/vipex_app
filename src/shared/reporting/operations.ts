export type TransitKind = 'in-transit-in' | 'in-transit-out';
export type Operation = TransitKind | 'shift-sales' | 'branch-stock';
export type OperationQuery = {
  from?: string;
  to: string;
  branchId?: string;
  otherBranchId?: string;
  locationId?: string;
  departmentId?: string;
  cashierId?: string;
  officeId?: string;
  waitingOnly?: boolean;
  byStatus?: boolean;
  status?: number;
  monthly?: boolean;
  page?: number;
};

type Option = { id: string; name: string };
export type OperationOptions = {
  branches: Option[];
  locations: (Option & { branchId: string })[];
  departments: Option[];
  cashiers: (Option & {
    branchId: string;
    locationId: string | null;
    departmentId: string | null;
  })[];
  offices: (Option & { locationId: string })[];
};

export type ShiftFigures = {
  sessions: number;
  payments: number;
  gross: number;
  sender: number;
  receiver: number;
  deliveryFee: number;
  deliveryPrincipal: number;
  outstanding: number;
  cash: number;
  mtn: number;
  telecel: number;
  airtel: number;
  credit: number;
};

export type ShiftSale = ShiftFigures & {
  period: string;
  start: string;
  end: string | null;
  branch: string;
  location: string | null;
  department: string | null;
  cashier: string;
  status: string;
};

export type Confirmation = {
  period: string;
  branch: string;
  cashier: string | null;
  location: string | null;
  accountant: string | null;
  cash: number;
  mtn: number;
  telecel: number;
  airtel: number;
};

export type SalesPeriod = ShiftFigures & {
  period: string;
  confirmed: number | null;
  unassigned: number | null;
};

export type StockStatusTotal = { status: number; count: number };
export type StockPeriod = {
  period: string;
  received: number;
  waiting: number;
};

export type StockItem = {
  tracking: string;
  booking: string | null;
  received: string;
  branch: string;
  origin: string;
  location: string | null;
  office: string | null;
  details: string;
  receiver: string | null;
  status: number;
  days: number;
};

export type TransitPeriod = {
  period: string;
  dispatched: number;
  received: number;
  inTransit: number;
  overdue: number;
  charges: number;
};
export type TransitItem = Omit<StockItem, 'office' | 'received'> & {
  dispatched: string;
  received: string | null;
  consignment: string | null;
  hours: number;
  charge: number;
};
type Result = { generatedAt: string; pageSize: number };
export type OperationsResult = Result &
  (
    | { kind: TransitKind; periods: TransitPeriod[]; items: TransitItem[] }
    | {
        kind: 'branch-stock';
        periods: StockPeriod[];
        items: StockItem[];
        statuses?: StockStatusTotal[];
      }
    | {
        kind: 'shift-sales';
        periods: SalesPeriod[];
        shifts: ShiftSale[];
        confirmations: Confirmation[];
        confirmationCount: number;
        accountsEnabled: boolean;
      }
  );
