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
export function InTransitIncomingStatisticsPage() {
  return <OperationsReport kind="in-transit-in" detail={false} />;
}
export function InTransitIncomingReportPage() {
  return <OperationsReport kind="in-transit-in" detail={true} />;
}
export function InTransitOutgoingStatisticsPage() {
  return <OperationsReport kind="in-transit-out" detail={false} />;
}
export function InTransitOutgoingReportPage() {
  return <OperationsReport kind="in-transit-out" detail={true} />;
}
export function BranchStockByStatusReportPage() {
  return <OperationsReport kind="branch-stock" detail byStatus />;
}
