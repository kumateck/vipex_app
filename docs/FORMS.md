# Forms (`src/shared/forms`)

> **Status:** implemented (2026-11-12). Three procurement forms, the HR employee form and the inventory forms (2026-12-10; one dialog listed as a gap) use it, plus the other forms listed under [Forms on the builder](#forms-on-the-builder). Every other form still uses its own `useState` or React Hook Form code. Plan and backlog: [modernization/05](modernization/05-formwizard-migration-plan.md), B-30 to B-32 in the [master plan](modernization/MASTER_PLAN.md).

The shared form builder renders create, edit and view forms from a list of field configs. A form built with it has:

- React Hook Form state;
- a Zod schema (the same rules the API enforces);
- inline field errors;
- a server error banner;
- an unsaved-changes prompt.

It also uses the [page layout templates](PAGE_LAYOUTS.md) (`FormPage`, `FormSection`).

## Layers

| Layer          | Owns                                                                                   | Location                                                      |
| -------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Field composer | Rendering typed fields, modes, conditions, grid                                        | `src/shared/forms/components`                                 |
| Form state     | `useEntityForm` (RHF + `zodResolver`, validate once touched, reset to a loaded record) | `src/shared/forms/hooks/use-entity-form.ts`                   |
| Server errors  | `useFormServerError`: maps the API error envelope to field errors and a banner message | `src/shared/forms/hooks/use-form-server-error.ts`             |
| Leave guard    | Dirty-form registry, one `NavigationLeaveGuard`, `LeaveFormDialog`, dialog close guard | `src/shared/forms/utils/dirty-form-registry.ts` and below     |
| Feature hook   | Schema, defaults, fields, payload mapping, RTK mutation, toasts, navigation            | feature `hooks/use-<form>-form.ts` and `utils/<form>-form.ts` |

The shared code never imports feature code, RTK endpoints or permission keys. Everything is exported from `src/shared/forms/index.ts`.

## Field types

| `type`                             | Stored value                                                                  | Renders                                                                                                                                                           |
| ---------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`, `email`, `tel`, `password` | `string`                                                                      | `Input`. `normalize(value)` rewrites each keystroke, for example `limitPhoneDigits`.                                                                              |
| `number`                           | `number \| null` (empty is `null`; unparsable text is kept so Zod rejects it) | `Input type="number"`                                                                                                                                             |
| `currency`                         | decimal `string` such as `"12.50"`, at most two decimals, empty `""`          | Text input with a `GH₵` prefix (`currency` overrides it). **Money never becomes a float in the form**: the feature converts the string to pesewas on submit.      |
| `textarea`                         | `string`                                                                      | `Textarea`, full row by default                                                                                                                                   |
| `select`                           | option `value` string (`''` when nothing is chosen)                           | Radix `Select`. Has a search box when `searchable` is set, or by default when there are more than 8 options (`ui/select-searchable`). `loading` shows "Loading…". |
| `checkbox`                         | `boolean`                                                                     | `Checkbox` with the label beside it                                                                                                                               |
| `date`                             | `Date \| undefined`                                                           | VIPEX `DatePicker`                                                                                                                                                |
| `datetime`                         | `Date \| undefined`                                                           | VIPEX `DateTimePicker` (`minuteStep`, `minDateTime`)                                                                                                              |
| `date-range`                       | `{ from, to } \| undefined`                                                   | VIPEX `DateRangePicker`                                                                                                                                           |
| `custom`                           | whatever the feature's control stores                                         | The field's `render({ id, name, value, onChange, onBlur, error, invalid, disabled, readOnly })` inside the standard label, required mark, help text and error.    |

The three date pickers sit on `ui/calendar` (react-day-picker 10.0.2; the upgrade from 9.14 left the calendar markup unchanged). The builder never renders a native `type="date"` or `type="datetime-local"` input (AGENTS.md date policy; covered by a test).

Common options on every field:

- `label`, `description`, `required` (shows `*` and `aria-required`), `disabled`;
- `span` (`1`, `2` or `'full'` grid columns);
- `visibleWhen(values)` and `disabledWhen(values)`;
- `readOnlyIn` (for example `['edit']` for a code that cannot change after creation).

## Modes

- `create` and `edit` render editable fields. `FormActions` labels the submit button "Create" or "Save changes" unless `submitLabel` is given. `submittingLabel` (for example "Creating...") replaces the label while saving, and `submitDisabled` keeps Save disabled (for example while a record loads).
- `view` makes every field read-only: text, number and textarea inputs get `readOnly`; select, checkbox and date pickers are disabled. Required marks are hidden. `FormActions` shows only **Back**.

## Behaviour

- **Validation:**
  - Zod via `zodResolver`.
  - A field is validated when it loses focus for the first time, then on each change.
  - On submit, every field is validated and focus moves to the first invalid field.
  - Messages appear under the field (`role="alert"`, linked with `aria-describedby`).
- **Edit prefill:** pass the loaded record as `values` to `useEntityForm`. The form resets when the record arrives or changes. Fields the user already edited are kept (`keepDirtyValues`).
- **Conditional fields:**
  - Only forms that use `visibleWhen` or `disabledWhen` watch values.
  - A hidden field keeps its value and is still validated by the schema, so model optional branches in the schema (for example with `superRefine`).
- **Submitting:** all fields are disabled and both buttons are disabled with a spinner on the submit button.
- **Server errors:**
  - The API returns `{ error: { code, message, details: { fields: ["/name: message"] } } }`. Each `fields` entry that names a field on the form becomes that field's error.
  - The message is shown in a dismissible banner above the sections and returned so the feature can toast it.
  - The banner clears on the next submit.
- **Unsaved changes:** see [Unsaved changes (leave guard)](#unsaved-changes-leave-guard).

## Unsaved changes (leave guard)

Every mounted form with unsaved edits registers in one app-wide registry
(`src/shared/forms/utils/dirty-form-registry.ts`). A form counts as unsaved while React Hook Form
reports it dirty and it is neither submitting nor just saved successfully.

**How a form registers (no per-page code for React Hook Form forms):**

| Building block                                | Registers                                                 |
| --------------------------------------------- | --------------------------------------------------------- |
| `Form` (`src/components/ui/form.tsx`)         | Always; `guardUnsavedChanges={false}` opts out (filters). |
| `FormFields`                                  | Outside `mode="view"`.                                    |
| `UnsavedChangesPrompt control={form.control}` | Forms on a plain `FormProvider` without `FormFields`.     |
| `useDirtyFormRegistration(dirty)`             | Forms kept in `useState`; pass your own dirty flag.       |

**What asks "Leave without saving?" (Keep editing / Leave):**

- In-app navigation to another path: links, the sidebar, rail, breadcrumbs, back and forward.
  `NavigationLeaveGuard` is mounted once in the pathless root route (`app-root` in `src/pages/index.tsx`) and is the app's
  only `useBlocker`, because a data router supports one blocker at a time.
- Closing a shared `Dialog` (`src/components/ui/dialog.tsx`) by Escape, an overlay click or the close
  button while a form inside it is unsaved. Forms register under the dialog's scope, so a dirty form
  on the page behind does not stop the dialog closing. Nested dialogs count forms in their children.
- Closing the desktop app; see [Client Applications](CLIENT_APPLICATIONS.md#desktop-application).

**What does not ask:**

- Closing or reloading the browser tab shows the browser's own prompt (`beforeunload`) instead; its
  text cannot be changed.
- A same-path change (search or hash only), and any navigation while saving or after a successful
  save.
- A dialog closed by the app itself: a Cancel button or a save that sets `open` to `false`. Cancel
  is treated as a deliberate discard.
- `Sheet` and `Drawer` close; they are not covered yet.
- If a save finishes while the question is open, the blocked navigation continues on its own.

It needs the data router (`createBrowserRouter` / `createHashRouter`), which the web and desktop
apps both use.

## Example

```tsx
// utils/supplier-form.ts: schema, defaults, fields and payload mapping
export const SUPPLIER_FIELDS: FormFieldConfig<SupplierFormValues>[] = [
  { type: 'text', name: 'name', label: 'Supplier name', required: true },
  { type: 'tel', name: 'telephone', label: 'Telephone', normalize: limitPhoneDigits, maxLength: 10 },
  { type: 'textarea', name: 'address', label: 'Address' },
];

// hooks/use-supplier-form.ts
const form = useEntityForm({ schema: supplierFormSchema, defaultValues: EMPTY_SUPPLIER, values });
const { serverError, handleServerError, clearServerError } = useFormServerError(form, names, 'Failed');
const onSubmit = form.handleSubmit(async (values) => {
  clearServerError();
  try { await createSupplier(toSupplierPayload(values)).unwrap(); navigate('/procurement/suppliers'); }
  catch (error) { toast.error(handleServerError(error)); }
});

// component: UI only
<FormProvider {...form}>
  <FormPage title="Create supplier" back={{ to: '/procurement/suppliers', label: 'Suppliers' }}
    onSubmit={onSubmit} footerActions={<FormActions mode="create" isSubmitting={…} onCancel={…} />}>
    <FormErrorBanner message={serverError} onDismiss={clearServerError} />
    <FormSection title="Supplier details"><FormFields fields={SUPPLIER_FIELDS} mode="create" /></FormSection>
  </FormPage>
  <UnsavedChangesPrompt control={form.control} />
</FormProvider>
```

## Forms on the builder

All three keep the same routes, permissions, API endpoints and request bodies. Tests compare the request bodies with the pre-builder code.

| Route                                                                     | Form                                  | Changes for users                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/procurement/suppliers/new`, `/procurement/suppliers/edit/:id`           | `ProcurementSupplierForm`             | Validation messages (name required; telephone empty or exactly 10 digits) now appear under the field instead of only as a toast. A failed save also shows the server message in a banner (the toast stays). Page title, back link, description, fixed action bar, loading skeleton, and "Supplier not found." with Retry on edit.                                                                                                                                        |
| `/procurement/fleet-policies/new`, `/procurement/fleet-policies/edit/:id` | `ProcurementFleetPolicyForm`          | Fields now have labels (they only had placeholders). The status select on edit is now an **Active rule** checkbox (the same `isActive` value). The replenish multiplier is checked for 1–5 in the browser, which the API already enforced. The branch ID is still create-only.                                                                                                                                                                                           |
| `/procurement/supplier-quotes/new`                                        | `ProcurementSupplierQuotesCreatePage` | Demand and supplier are required inline, where before there was a toast. Quantity ≥ 1 and unit cost ≥ 0 are checked in the browser (the API already enforced them). Unit cost stays in **pesewas**, now labelled so. It now has a Cancel button.                                                                                                                                                                                                                         |
| `/hr/employees/new`, `/hr/employees/edit/:id`                             | `EmployeeCreateEditPage`              | Four sections (personal, payment, placement and employment, and on edit only confirmation and termination). Each rule shows under its field; before, Save just stayed disabled. Bank and mobile money fields are disabled unless their method is chosen. The profile photo uses the existing `ImageUploadField` through a `Controller`, since the builder has no image field. See [HR_PAYROLL_FOUNDATION.md](HR_PAYROLL_FOUNDATION.md#page-behaviour-erp-layout-wave-4). |

Inventory forms (2026-12-10) use the builder through `InventoryFormPage` or `InventoryFieldsFormPage` (its fixed bar renders `FormActions`) and `useInventoryFormSubmit` (`src/features/inventory/shared`), which runs the mutation, the success toast, the redirect and the server error banner. The list, what changed for users and QA steps are in [INVENTORY_IMPLEMENTATION.md](INVENTORY_IMPLEMENTATION.md#forms-on-the-shared-form-builder-2026-12-10).

| Route                                                                                                                                                      | Form                                                                                              | Not on the builder (gap)                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/inventory/categories/new`, `/inventory/categories/edit/:id`                                                                                              | `InventoryCategoryForm`                                                                           | None                                                                                                                                                |
| `/inventory/locations/new`, `/inventory/locations/edit/:id`                                                                                                | `InventoryLocationForm`                                                                           | None                                                                                                                                                |
| `/inventory/products/new`, `/inventory/products/edit/:id`                                                                                                  | `InventoryProductForm`                                                                            | Unit conversion rows: a `useFieldArray` block in the same form (no `ARRAY`)                                                                         |
| `/inventory/stock-movements/new`                                                                                                                           | `StockMovementForm`                                                                               | None                                                                                                                                                |
| `/inventory/stock-adjustments/new`                                                                                                                         | `StockAdjustmentForm`                                                                             | None                                                                                                                                                |
| `/inventory/stock-maintenance/new`, maintenance detail                                                                                                     | `StockMaintenanceForm`, `StockMaintenanceResolveForm`                                             | None                                                                                                                                                |
| `/inventory/stock-transfers/edit/:id`                                                                                                                      | `StockTransferStatusForm`                                                                         | None                                                                                                                                                |
| `/inventory/stock-lots/new`                                                                                                                                | `StockLotsCreatePage`                                                                             | None                                                                                                                                                |
| `/inventory/stock-count-sessions/new`                                                                                                                      | `StockCountSessionsCreatePage`                                                                    | Product scope: the existing `MultiSelect` in a `custom` field (no multi-select type)                                                                |
| `/inventory/stock-allocation-policy/edit`                                                                                                                  | `StockAllocationPolicyEditPage`                                                                   | None                                                                                                                                                |
| `/inventory/audit/corrections/new`, `/inventory/approval-policies/new`, `/inventory/tasks/new`, `/inventory/replenishment-proposals/new`, task detail scan | `InventoryFieldsFormPage`, `InventoryTaskScanForm`                                                | IDs are still typed as text (no async entity select yet), as before                                                                                 |
| `/inventory/stock-requests/new`                                                                                                                            | `StockRequestForm`                                                                                | Request lines: the existing `useFieldArray` table in the same form (no `ARRAY`)                                                                     |
| `/inventory/stock-transfers/receive/:id`, `/inventory/stock-requests/acknowledge/:requestId/:lineId`                                                       | `StockTransferReceiveForm`, `StockRequestAcknowledgeForm` (shared `ReceiptAcknowledgementFields`) | Damaged / missing quantity with its unit beside it: a `custom` field. Pre-save quantity checks stay toasts (`validate` in `useInventoryFormSubmit`) |
| `/inventory/stock-requests/fulfill/:requestId/:lineId`                                                                                                     | `StockRequestFulfillPage`                                                                         | Over-available warning under the quantity: a `custom` field                                                                                         |
| Request issue page, "Set Issue Quantity" dialog                                                                                                            | `StockRequestIssueQuantityDialog`                                                                 | Not moved: it saves nothing (it sets a number on the issue page), and the builder's dialog guard would add a leave prompt                           |

Feature files:

- `src/features/procurement/utils/{supplier-form,fleet-policy-form,supplier-quote-form}.ts`
- `src/features/procurement/hooks/{use-supplier-form,use-fleet-policy-form,use-supplier-quote-form}.ts`
- `src/features/procurement/components/{procurement-supplier-form,procurement-fleet-policy-form}/`

## Not built yet (documented gaps against plan 05)

| Plan 05 item                                                   | Current state                                                                                               |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `view` mode renders values with no inputs                      | Uses read-only and disabled inputs. The layout is the same in every mode.                                   |
| Hidden fields leave validation (`shouldUnregister`)            | Hidden fields keep their values and are validated by the schema                                             |
| Async select (`loadOptions`), multi-select, `dependsOn`        | Not built. Selects take a ready list of options.                                                            |
| Radio, switch, slider, time, upload, image, signature          | Not built. A `custom` field (render prop) covers one-off controls.                                          |
| `ARRAY` (repeatable rows) and `StepWorkflow`                   | Not built; needed for the parcel booking pilot (B-51)                                                       |
| `FormDialog`, permission-aware `FormActions`, `shared/actions` | Not built                                                                                                   |
| Lazy field renderers                                           | The renderers are imported directly. They are small, and the date pickers were already in the shared chunk. |
| Retry re-submits the last values                               | The user submits again; the banner clears on submit                                                         |

## Tests

- `src/shared/forms/forms.test.tsx` covers:
  - all field types render with labels, required marks and the grid;
  - no native date inputs;
  - `visibleWhen`;
  - view and `readOnlyIn` modes;
  - the field-state helpers;
  - server field-error parsing;
  - the navigation guard rule;
  - number and currency parsing (`12.345` → `12.34`, no float);
  - `FormActions` by mode;
  - the error banner.
- `forms.test.tsx` also covers the `custom` field (rendered inside the label frame, gets `disabled`) and `FormActions` `submittingLabel` / `submitDisabled`.
- Inventory: `src/features/inventory/{categories,locations,products}/utils/*-form.test.ts(x)`, `stock/utils/stock-create-forms.test.ts`, `stock/utils/inventory-admin-forms.test.ts` and `stock/utils/stock-workflow-forms.test.ts` check the request bodies against the pre-builder code, the required-field messages, edit prefill and which fields each mode shows.
- `src/shared/forms/components/unsaved-changes-prompt.test.tsx` checks that the prompt and `NavigationLeaveGuard` mount in a data router and stay closed until navigation is blocked.
- `src/shared/forms/utils/dirty-form-registry.test.ts` covers the registry (dirty, clean, unmount, dialog scopes including nested dialogs, change notifications) and the rules for an unsaved form and a blocked route change.
- Manual leave-guard checks (web and desktop):
  1. Type in a create form, click a sidebar entry: the dialog appears; **Keep editing** keeps the text, **Leave** navigates.
  2. Type in a form, press browser back: same dialog.
  3. Type in a form inside a dialog, press Escape or click outside: the dialog asks; **Keep editing** keeps the dialog open.
  4. Save the form: navigation after the save is not blocked.
  5. Type in a form and reload the tab: the browser's own prompt appears.
- `src/features/procurement/utils/procurement-forms.test.tsx` covers:
  - request bodies identical to the old pages, for supplier, fleet policy (create and update) and quote;
  - validation messages and API bounds;
  - which fields appear in each mode;
  - mapping records into form values;
  - the supplier field rendering (10-digit numeric telephone).

`src/components/ui/calendar.test.tsx` covers the shared calendar on react-day-picker 10: single selection, range start/middle/end, month and year dropdowns, disabled days, and the `DatePicker` / `DateRangePicker` trigger text.

Manual date picker check after a react-day-picker upgrade: open a single date picker, a date and time picker, and a range picker. In each, check that the popover opens with keyboard focus on the selected day (or today), the arrow keys move between days, Escape closes it, and the chosen value appears on the trigger. In the range picker, check that two months show side by side on desktop.

QA steps: [PROCUREMENT_QA_CHECKLIST.md](PROCUREMENT_QA_CHECKLIST.md#forms-built-with-the-shared-form-builder).
