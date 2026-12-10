import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { type VxColumnDef } from '@/shared/datatable';
import type { Payslip } from '../../api/payroll.api';
import { payslipMoney } from '../../utils/payroll-bank-export';

export const PAYSLIP_COLUMNS: VxColumnDef<Payslip>[] = [
  {
    id: 'payslipNumber',
    accessorKey: 'payslipNumber',
    header: 'Payslip No.',
    enableHiding: false,
  },
  { id: 'employeeName', accessorKey: 'employeeName', header: 'Employee' },
  {
    id: 'netPay',
    accessorKey: 'netPayPsw',
    header: 'Net Pay',
    cell: ({ row }) => payslipMoney(row.original.netPayPsw),
  },
  {
    id: 'issuedAt',
    accessorKey: 'issuedAt',
    header: 'Issued',
    cell: ({ row }) => row.original.issuedAt?.slice(0, 10) ?? '-',
  },
  {
    id: 'status',
    accessorKey: 'deliveryStatus',
    header: 'Status',
    cell: ({ row }) => row.original.deliveryStatus ?? '-',
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => (
      <div className="text-right">
        <Button asChild variant="ghost" size="sm">
          <Link to={`/payroll/payslips/${row.original.id}`}>Open</Link>
        </Button>
      </div>
    ),
  },
];
