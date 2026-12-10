# 05 — FormWizard and Action Standardization Plan

> **Status:** Phase 3 core implemented (2026-11-12, uncommitted). Current behaviour lives in [`docs/FORMS.md`](../FORMS.md), which also lists every item below that is **not built yet** (view mode without inputs, `shouldUnregister` for hidden fields, async/multi select, ARRAY, StepWorkflow, FormDialog, permission-aware actions, `shared/actions`, remaining field types). The first forms migrated were procurement suppliers, fleet policy rules and supplier quotes instead of branches/locations/warehouses (§6.1), because those pages were already in the supply chain wave. Dependencies: RHF 7.92.0, Zod 4.6.7, `@hookform/resolvers` 7.0.6, react-day-picker 10.0.2.

## 1. Current state [V]

- React Hook Form 7.66 is used in 52 files; `zodResolver` in 20; Zod 4.1.12.
- About **145 `onSubmit` forms are `useState`-driven**, with no schema validation on the client.
- Two form primitives compete: `ui/form.tsx` (14 importers) and `ui/field.tsx` (72 importers).
- Create/edit routing is enforced by `scripts/enforce-create-edit-architecture.ts`: 51 create, 24 edit and 4 legacy redirects. Each `new` and `edit/[id]` pair shares one component. **That rule stays.**
- Dialogs: 94 `*-dialog.tsx` files.
- The pilot form, parcel booking, already uses RHF with `useFieldArray` (`parcel-create/use-parcel-create-form-workflow.ts:4,50`, 294 lines). Its UI is split over 22 files.

## 2. Target separation [P]

| Layer                                          | Owns                                                                                                                                   | Location                                              |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **Field composer** (`FormWizard`)              | Rendering typed fields from a `fields` array, per-field error subscription, lazy renderers, layout grid, `mode` (create, edit or view) | `src/shared/forms`                                    |
| **Step workflow** (`StepWorkflow`)             | Multi-step navigation, per-step validation (`trigger(stepFields)`), progress, back/next, resume                                        | `src/shared/forms/step-workflow` (separate component) |
| **Form actions** (`FormActions`, `FormDialog`) | Submit, cancel, retry, submitting state, server error banner, permission-gated buttons                                                 | `src/shared/forms/actions`                            |
| **Feature hook** (`use-<feature>-form.ts`)     | Zod schema, default and prefilled values, RTK mutation, business rules, toasts, navigation                                             | Feature `hooks/`                                      |

The shared renderer never imports feature code, RTK endpoints or permission constants. This follows AGENTS.md rule 7: logic lives in hooks.

## 3. Field registry (port from ORYX `a1466a65`)

| Type                                                              | Source                              | VIPEX adaptation                                                                                                                                        |
| ----------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TEXT, PASSWORD, TEXTAREA, NUMBER, CHECKBOX, RADIO, SWITCH, SLIDER | ORYX                                | Restyle with tokens                                                                                                                                     |
| CURRENCY                                                          | **New**                             | Wraps NUMBER; GHS formatting; value stored as a decimal string so floats never enter financial values (**implemented**: two decimals max, `GH₵` prefix) |
| PHONE                                                             | **New**                             | Reuses `customer-phone-lookup-field.tsx` normalization                                                                                                  |
| SELECT (sync or async, single or multiple)                        | ORYX                                | Replaces `searchable-select` and `select-searchable`; `loadOptions(search,page,signal)` maps onto existing `/options` endpoints                         |
| DATE, DATETIME, DATE_RANGE, MONTH, TIME                           | ORYX contract, **VIPEX components** | Must render `DatePicker`, `DateTimePicker` and `DateRangePicker` (AGENTS.md date policy); the `lint:date-inputs` check keeps passing                    |
| UPLOAD, IMAGE                                                     | ORYX contract                       | Wrap `file-drop-upload` and `image-drop-upload`; `persisted` support                                                                                    |
| SIGNATURE                                                         | ORYX contract                       | Wrap the existing `ui/react-signature`; keep the stored format                                                                                          |
| ARRAY (repeatable line items)                                     | **New**                             | `useFieldArray` with a stable `keyName`, min/max rows, add/remove/reorder; nested `fields` per row                                                      |
| CUSTOM                                                            | ORYX                                | Lazy `load()` with an error boundary                                                                                                                    |
| RICHTEXT                                                          | —                                   | Not ported                                                                                                                                              |

Typing: `name: FieldPathByValue<TValues, V>` and fields declared `as const satisfies readonly WizardField<Values>[]`. This removes the need for unsafe casts.

Conditional fields:

- `visibleWhen?: (values) => boolean` and `disabledWhen`, evaluated through `useWatch` on the dependency names only.
- `dependsOn: Path[]` so a dependent async select resets when its parent changes.

## 4. Behaviours

- **Modes:** `view` renders read-only values with no inputs, sharing one field list with create and edit. This removes the separate "details" layouts where those exist.
- **Prefill:** the feature hook passes `defaultValues` from the RTK query; the form calls `reset()` when the record ID changes, never on every refetch, so in-progress edits are not wiped.
- **Submit states:** the button is disabled while submitting; the server error banner maps the backend `{error:{code,message,details}}` envelope (`src/server/middlewares/error-handler.types.ts`) to field errors when `details` names a field; Retry re-submits the last values.
- **Unsaved changes:** `useUnsavedChangesGuard(form.formState.isDirty)` uses React Router `useBlocker` plus `beforeunload`. Electron desktop tabs reuse the same hook.
- **Accessibility:** label `htmlFor`, `aria-invalid`, `aria-describedby` for errors and descriptions, focus moves to the first invalid field on submit, and errors are announced through a live region.
- **Permission-aware actions:** `FormActions` takes `permission` keys and hides or disables accordingly. The backend still authorizes.

## 5. Action pattern [P]

`src/shared/actions` provides:

- `defineActions<TRow>([{ id:'approve', label, icon, permission, confirm?, run }])`;
- `<RowActions>`, `<BulkActions>` and `<PageActions>` rendering from that list;
- `usePermittedActions`.

Destructive or financial actions (`delete`, `reverse`, `approve payment`) require `confirm` with a typed summary. These cover create, edit, view, approve, reject, delete, print and export.

## 6. Migration order

1. Phase 3: build `shared/forms` and `shared/actions` with tests; port 3 low-risk forms (e.g. branches, locations, warehouses create/edit).
2. Phase 5 pilot: parcel booking.
   - `parcel-create-form.tsx` and the `parcel-card-*` sections become a FormWizard with an ARRAY of parcels.
   - Customer lookup stays a CUSTOM field.
   - `use-parcel-create-form-workflow.ts` keeps all business rules and the submit/print logic **unchanged**; only the rendering moves.
   - Receipt output must be identical (`build-parcel-create-receipt.test.ts` stays green).
3. Then migrate `useState` forms opportunistically: whenever a feature is touched, never in bulk.

## 7. Tests

- Port the ORYX form tests (about 45 cases) to `bun test` with Testing Library.
- Add: CURRENCY rounding, with no float drift on `0.1 + 0.2` style inputs; ARRAY add, remove and reorder keep their values; `visibleWhen` hides fields and removes them from validation (`shouldUnregister` per field); view mode renders no inputs; the unsaved-changes guard blocks navigation while dirty.
- Pilot regression: book 1 and 3 parcels, with sender paid and unpaid; receipt and sticker print payloads match the pre-migration snapshots.

## 8. Acceptance criteria

- No form imports both `ui/form` and `shared/forms`.
- The pilot booking flow produces identical API payloads (captured network request diff) and identical receipts.
- The form opens in under 150 ms on a mid-range machine. Baseline is measured in the Phase 3 spike with the React Profiler.
