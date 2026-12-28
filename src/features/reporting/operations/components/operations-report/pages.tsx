import { OperationsReport } from './operations-report';
export function CashierShiftSalesReportPage() {
  return <OperationsReport kind="shift-sales" detail={true} />;
}
export function CashierShiftSalesStatisticsPage() {
  return <OperationsReport kind="shift-sales" detail={false} />;
}
export function BranchStockReportPage() {
  return <OperationsReport kind="branch-stock" detail={true} />;
}
export function BranchStockStatisticsPage() {
  return <OperationsReport kind="branch-stock" detail={false} />;
}
