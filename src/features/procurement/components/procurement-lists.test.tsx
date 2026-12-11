import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

const page = <T,>(rows: T[]) => ({
  data: { data: rows, meta: { page: 1, pageSize: 20, totalRecords: rows.length, totalPages: 1 } },
  isLoading: false,
  isFetching: false,
  error: undefined,
  refetch: () => {},
});
const calls: Record<string, unknown[]> = {};
const mutation = () => [() => ({ unwrap: async () => ({}) }), { isLoading: false }];
const record = (name: string, result: unknown) => (args: unknown) => {
  (calls[name] ??= []).push(args);
  return result;
};

mock.module('../api/procurement.api', () => ({
  useListProcurementPurchaseOrdersQuery: record(
    'po',
    page([
      {
        id: 'po1',
        poNo: 'PO-2026-0114',
        supplierId: 'sup_accra',
        status: 1,
        createdBy: 'ama',
        createdAt: '2026-11-10T10:12:00Z',
      },
      {
        id: 'po2',
        poNo: 'PO-2026-0115',
        supplierId: 'sup_tema',
        status: 9,
        createdBy: 'kofi',
        createdAt: null,
      },
    ]),
  ),
  useListProcurementSupplierQuotesQuery: record(
    'quotes',
    page([
      {
        id: 'q1',
        quoteNo: 'SQ-0071',
        demandId: 'DM-1',
        supplierId: 'sup_tema',
        totalCostPsw: 1250000,
        status: 1,
      },
      {
        id: 'q2',
        quoteNo: 'SQ-0068',
        demandId: 'DM-2',
        supplierId: 'sup_accra',
        totalCostPsw: 480000,
        status: 2,
      },
    ]),
  ),
  useListProcurementGoodsReceiptsQuery: record(
    'receipts',
    page([
      {
        id: 'g1',
        receiptNo: 'GR-0033',
        purchaseOrderId: 'PO-1',
        receivedBy: 'kwame',
        createdAt: '2026-11-05T11:20:00Z',
      },
    ]),
  ),
  useListProcurementDemandConsolidationsQuery: record(
    'consolidations',
    page([
      {
        id: 'c1',
        consolidationNo: 'DC-0012',
        sourceRootLocationId: 'Kumasi',
        targetMainStoreLocationId: null,
        createdBy: 'ama',
        createdAt: '2026-11-08T08:45:00Z',
      },
    ]),
  ),
  useAcceptProcurementSupplierQuoteMutation: mutation,
  useListProcurementDemandsQuery: record(
    'demands',
    page([
      {
        id: 'd1',
        demandNo: 'DM-0402',
        itemCode: 'BW-01',
        itemName: 'Bubble wrap',
        quantity: 12,
        unit: 'rolls',
        status: 0,
        urgency: 3,
        estimatedTotalPsw: 96000,
        sourceModule: 'inventory',
      },
      {
        id: 'd2',
        demandNo: 'DM-0390',
        itemCode: 'TP-02',
        itemName: 'Packing tape',
        quantity: 40,
        unit: 'rolls',
        status: 2,
        urgency: 1,
        estimatedTotalPsw: 32000,
        sourceModule: 'operations',
      },
    ]),
  ),
  useApproveProcurementDemandMutation: mutation,
  useRejectProcurementDemandMutation: mutation,
  useListPurchaseRequestsQuery: record(
    'requests',
    page([
      {
        id: 'r1',
        requestNo: 'PR-0091',
        title: 'Printer ribbons',
        amountPsw: 35000,
        status: 1,
        supplierName: null,
        requestedByName: 'Ama',
      },
      {
        id: 'r2',
        requestNo: 'PR-0092',
        title: 'Toner',
        amountPsw: 12000,
        status: 0,
        supplierName: 'Tema Packaging Ltd',
        requestedByName: null,
      },
    ]),
  ),
  useApprovePurchaseRequestMutation: mutation,
  useRejectPurchaseRequestMutation: mutation,
  useListProcurementSuppliersQuery: record(
    'suppliers',
    page([
      {
        id: 's1',
        name: 'Tema Packaging Ltd',
        contactPerson: null,
        email: 'sales@tema.test',
        telephone: '0302000000',
        isActive: true,
      },
      {
        id: 's2',
        name: 'Accra Paper Co',
        contactPerson: 'Efua',
        email: null,
        telephone: null,
        isActive: false,
      },
    ]),
  ),
  useUpdateProcurementSupplierMutation: mutation,
  useListProcurementSupplierOptionsQuery: () => ({
    data: [{ id: 's1', name: 'Tema Packaging Ltd' }],
  }),
  useConvertProcurementDemandsToPurchaseRequestsMutation: mutation,
}));

const { ProcurementPurchaseOrdersListPage } = await import('./procurement-purchase-orders-list');
const { ProcurementSupplierQuotesListPage } = await import('./procurement-supplier-quotes-list');
const { ProcurementGoodsReceiptsListPage } = await import('./procurement-goods-receipts-list');
const { ProcurementDemandConsolidationsListPage } = await import(
  './procurement-demand-consolidations-list'
);

const { ProcurementDemandsApprovalsPage } = await import('./procurement-demands-approvals');
const { ProcurementRequestsApprovalsPage } = await import('./procurement-requests-approvals');

const { ProcurementSuppliersListPage } = await import('./procurement-suppliers-list');

const { ProcurementDemandsListPage } = await import('./procurement-demands-list');
const { ProcurementRequestsListPage } = await import('./procurement-requests-list');

const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

describe('procurement list pages on the ERP list template', () => {
  it('purchase orders: title, create action, status labels and the same first request', () => {
    const html = render(<ProcurementPurchaseOrdersListPage />);
    expect(html).toContain('<h1');
    expect(html).toContain('Purchase orders');
    expect(html).toContain('href="/procurement/purchase-orders/new"');
    expect(html).toContain('Partially received');
    expect(html).toContain('Unknown'); // unknown status keeps the old label
    expect(html).toContain('1–2 of 2');
    expect(calls.po?.[0]).toMatchObject({ page: 1, pageSize: 30 });
  });

  it('supplier quotes: Accept only for submitted quotes, amounts formatted as before', () => {
    const html = render(<ProcurementSupplierQuotesListPage />);
    expect(html).toContain((1250000).toLocaleString());
    const acceptButtons = html.match(/<button[^>]*>Accept<\/button>/g) ?? [];
    expect(acceptButtons).toHaveLength(2);
    expect(acceptButtons.filter((b) => b.includes('disabled=""'))).toHaveLength(1);
  });

  it('goods receipts and consolidations render with titles, dates, dashes and search', () => {
    const receipts = render(<ProcurementGoodsReceiptsListPage />);
    expect(receipts).toContain('Goods receipts');
    expect(receipts).toContain('05 Nov 2026');
    expect(receipts).toContain('placeholder="Search receipt, PO or supplier"');
    // No search typed yet: the first request sends none.
    expect(calls.receipts?.[0]).toMatchObject({ page: 1, pageSize: 30 });
    expect((calls.receipts?.[0] as { search?: string }).search).toBeUndefined();
    const consolidations = render(<ProcurementDemandConsolidationsListPage />);
    expect(consolidations).toContain('Demand consolidations');
    expect(consolidations).toContain('—');
    expect(consolidations).toContain('placeholder="Search number, location or item"');
  });

  it('demand approvals: Open tab filters on the server, reject happens in a dialog', () => {
    const html = render(<ProcurementDemandsApprovalsPage />);
    expect(html).toContain('Demand approvals');
    expect(html).toContain('role="tablist"');
    // Item group: name, code and quantity on their own labelled lines.
    expect(html).toContain('<span>Bubble wrap</span>');
    expect(html).toContain('<span>BW-01</span>');
    expect(html).toContain('12 rolls');
    expect(html).not.toContain('Reason for rejection'); // no inline reason inputs any more
    expect(calls.demands?.[0]).toMatchObject({ page: 1, pageSize: 30, filters: { status: 0 } });
  });

  it('purchase request approvals: pending-only server filter, paged, amount as before', () => {
    const html = render(<ProcurementRequestsApprovalsPage />);
    expect(html).toContain('Purchase request approvals');
    expect(html).toContain((35000).toLocaleString());
    expect(html).toContain('1–2 of 2');
    expect(calls.requests?.[0]).toMatchObject({
      page: 1,
      pageSize: 30,
      filters: { pendingOnly: true },
    });
  });

  it('suppliers: server search request, status badges and dashes as before', () => {
    const html = render(<ProcurementSuppliersListPage />);
    expect(html).toContain('Suppliers');
    expect(html).toContain('Tema Packaging Ltd');
    expect(html).toContain('Inactive');
    expect(html).toContain('placeholder="Search suppliers"');
    expect(calls.suppliers?.[0]).toMatchObject({ page: 1, pageSize: 30 });
  });

  it('demands list: only open demands can be selected; filters and request unchanged', () => {
    calls.demands = [];
    const html = render(<ProcurementDemandsListPage />);
    expect(html).toContain('Procurement demands');
    expect(html).toContain('Select all rows on this page');
    const rowBoxes = html.match(/<button[^>]*aria-label="Select row"[^>]*>/g) ?? [];
    expect(rowBoxes).toHaveLength(2);
    expect(rowBoxes.filter((box) => box.includes('disabled=""'))).toHaveLength(1);
    expect(html).toContain('Critical');
    expect(html).toContain('Converted to PR');
    expect(html).toContain((96000).toLocaleString());
    expect(calls.demands?.[0]).toMatchObject({ page: 1, pageSize: 30 });
  });

  it('purchase requests list: Draft for other statuses, dashes and the same request', () => {
    calls.requests = [];
    const html = render(<ProcurementRequestsListPage />);
    expect(html).toContain('Purchase requests');
    expect(html).toContain('Submitted');
    expect(html).toContain('Draft');
    expect(html).toContain('placeholder="Search request no/title"');
    expect(calls.requests?.[0]).toMatchObject({ page: 1, pageSize: 30 });
  });
});
