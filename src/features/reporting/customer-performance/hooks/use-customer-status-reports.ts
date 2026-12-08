import { useMemo, useState } from 'react';
import { BranchType } from '@/db/schemas/enums';
import type {
  CustomerOverdueBand,
  CustomerOverdueReport,
  InactiveCustomerDays,
  InactiveCustomersReport,
} from '@/shared/reporting';
import { useAuthStore } from '@/stores/auth-store';
import {
  useGetInactiveCustomerBranchesQuery,
  useLazyGetCustomerOverdueQuery,
  useLazyGetInactiveCustomersQuery,
} from '../services';
import { customerOverdueDocument, inactiveCustomersDocument } from '../utils';
import { useLoadedCustomerReport } from './use-loaded-customer-report';

export function useInactiveCustomers() {
  const user = useAuthStore((state) => state.user);
  const isHeadOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const companyName = user?.company?.name ?? 'Company';
  const [branchId, setBranchId] = useState('all');
  const [days, setDays] = useState<InactiveCustomerDays>('90');
  const branches = useGetInactiveCustomerBranchesQuery(undefined, { skip: !isHeadOffice });
  const [load, result] = useLazyGetInactiveCustomersQuery();
  const { report, apply } = useLoadedCustomerReport<InactiveCustomersReport>(
    `${user?.id}/${user?.company?.id}/${user?.branch?.id}`,
  );
  const document = useMemo(
    () => (report ? inactiveCustomersDocument(companyName, report) : undefined),
    [companyName, report],
  );
  return {
    document,
    isFetching: result.isFetching,
    isError: result.isError,
    isHeadOffice,
    branches,
    branchId,
    setBranchId,
    branchName: user?.branch?.name ?? 'My branch',
    days,
    setDays,
    load: () =>
      void apply(
        load({ days, branchId: isHeadOffice && branchId !== 'all' ? branchId : undefined }),
      ),
  };
}

export function useCustomerOverdue() {
  const user = useAuthStore((state) => state.user);
  const companyName = user?.company?.name ?? 'Company';
  const [band, setBand] = useState<CustomerOverdueBand>('all');
  const [customerSearch, setCustomerSearch] = useState('');
  const [load, result] = useLazyGetCustomerOverdueQuery();
  const { report, apply } = useLoadedCustomerReport<CustomerOverdueReport>(
    `${user?.id}/${user?.company?.id}/${user?.branch?.id}`,
  );
  const document = useMemo(
    () => (report ? customerOverdueDocument(companyName, report) : undefined),
    [companyName, report],
  );
  return {
    document,
    isFetching: result.isFetching,
    isError: result.isError,
    band,
    setBand,
    customerSearch,
    setCustomerSearch,
    load: () => void apply(load({ band, customerSearch: customerSearch.trim() || undefined })),
  };
}
