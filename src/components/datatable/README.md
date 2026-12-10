# DataTable

Reusable table component built with `shadcn/ui` and TanStack Table 9, used through `@/shared/datatable` (see `docs/DATATABLE.md`). Write columns with `VxColumnDef` from `@/shared/datatable`; do not import `@tanstack/react-table` directly.

Screen cells use the application-wide wrapping policy in `src/components/ui/table-content.css`.
Long content, unbroken words, nested single-line text, and clamped previews wrap without hiding
values; rows expand. Content is bounded to 24rem, with existing narrower location widths retained.
The same policy covers plain HTML tables. Calendar grids and print layouts are excluded.

## Modes

- `server`: uses backend pagination (`page`, `pageSize`, `sort`, `search`, `filters`) and expects `meta`.
- `client`: local pagination/filter/sort.
- `grid`: no pagination (plain list/grid table).

## Server Example

```tsx
import { DataTable, type ServerPaginatedData } from '@/components/datatable';
import type { PaginationRequestDto } from '@/server/types/pagination.types';

type UserFilters = { companyId?: string | null; roleId?: string | null };

function UsersTable() {
  const [rows, setRows] = useState<UserDto[]>([]);
  const [meta, setMeta] = useState({
    totalRecords: 0,
    totalPages: 1,
    page: 1,
    pageSize: 20,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [loading, setLoading] = useState(false);

  const fetchUsers = async (request: PaginationRequestDto<UserFilters>) => {
    setLoading(true);
    const res = await api.users.list(request);
    const payload = res.data as ServerPaginatedData<UserDto>;
    setRows(payload.data);
    setMeta(payload.meta);
    setLoading(false);
  };

  return (
    <DataTable
      mode="server"
      data={rows}
      columns={columns}
      meta={meta}
      loading={loading}
      serverFilters={{ companyId: 'cmp_001' }}
      onRequestChange={fetchUsers}
      searchPlaceholder="Search users..."
    />
  );
}
```

## Loading behavior

`loading` shows the skeleton only when `data` is empty. When rows are present, they stay visible
and an **Updating…** badge appears in the table corner with `aria-busy`. Passing a query's
`isFetching` therefore no longer hides a loaded table during background refreshes. To show the
skeleton for new arguments, pass the query's `currentData` rows, which are empty until the new
arguments load.

Pass `getRowId` when live records can reorder. The table uses that ID for row components and
selection, so a refresh keeps selection on the same record.

## Client Example

```tsx
<DataTable mode="client" data={rows} columns={columns} />
```

## Grid (No Pagination) Example

```tsx
<DataTable mode="grid" data={rows} columns={columns} />
```
