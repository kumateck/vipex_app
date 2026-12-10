import { useCallback } from 'react';
import {
  useGetPayrollBankExportQuery,
  useListPayslipsQuery,
  type PayrollCycle,
} from '../api/payroll.api';
import { bankExportCsvRows, downloadCsv } from '../utils/payroll-bank-export';

/** Payslips for the selected cycle plus the bank export download. */
export function usePayrollPayslips(cycles: PayrollCycle[], selectedCycleId: string) {
  const query = useListPayslipsQuery(
    { payrollCycleId: selectedCycleId, pageSize: 100 },
    { skip: !selectedCycleId },
  );
  const { data: exportData } = useGetPayrollBankExportQuery(selectedCycleId, {
    skip: !selectedCycleId,
  });
  const exportRows = exportData?.rows ?? [];

  const exportBankCsv = useCallback(() => {
    const cycle = cycles.find((item) => item.id === selectedCycleId);
    downloadCsv(`${cycle?.name ?? 'payroll'}-bank-export.csv`, bankExportCsvRows(exportRows));
  }, [cycles, selectedCycleId, exportRows]);

  return {
    payslips: query.data?.data ?? [],
    loading: Boolean(selectedCycleId) && query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error ? 'Payslips could not be loaded.' : null,
    refetch: query.refetch,
    canExport: Boolean(selectedCycleId) && exportRows.length > 0,
    exportBankCsv,
  };
}
