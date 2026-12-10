# 03 — Component Gap Analysis

> **Status:** planning document. Each row is classed as one of:
>
> - **Adopt:** port from ORYX with small changes.
> - **Adapt:** port, but it needs compatibility work.
> - **Keep:** the VIPEX version is adequate.
> - **Missing:** neither repository has it.
> - **ORYX-only:** do not port.

## Target layout [P]

```
src/shared/
  theme/        tokens, provider bridge to appearance-store, density, document scale
  forms/        FormWizard, field registry, fields/, StepWorkflow, form-actions
  datatable/    Server/Client/List/Draggable tables, hooks, lib, adapters/legacy
  actions/      ActionBar, RowActions, ConfirmAction, usePermittedActions
  feedback/     PageState (loading/empty/error/retry), StaleNotice, toasts wrapper
  layout/       PageHeader, Toolbar, Section, WorkspaceShell parts
  contracts/    DTOs shared by client and server (pagination, envelopes)
src/components/ui/   shadcn primitives (kept; consumed by shared/*)
```

This matches AGENTS.md rules 5 and 8: each folder exposes an `index.ts`, and feature code imports through it.

## Inventory

| Area                                                           | VIPEX today                                                                                | ORYX                                                   | Verdict                   | Notes                                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------ | ------------------------- | --------------------------------------------------------------------------- |
| Buttons, inputs, select, dialog, popover, tabs, tooltip, sheet | shadcn in `src/components/ui` (59 entries)                                                 | shadcn `radix-nova`, 29 files                          | **Keep**                  | Restyle through tokens only; no API change                                  |
| Combobox                                                       | `creatable-combobox`, `searchable-select`, `select-searchable` (duplicate)                 | `combobox.tsx` (Base UI) + `SearchableSelect` (cmdk)   | **Adapt**                 | Merge the two searchable selects into the FormWizard `SELECT`               |
| Date / date-time / range pickers                               | `ui/date-picker.tsx`, `date-time-picker.tsx`, `date-range-picker.tsx` (react-day-picker 9) | date fields on react-day-picker 10                     | **Keep** VIPEX components | AGENTS.md mandates them; wrap them as FormWizard renderers                  |
| Time, month, month-range                                       | ad hoc                                                                                     | `time-field`, `month-field`, `month-range-field`       | **Adopt**                 | Build on the VIPEX pickers                                                  |
| Signature                                                      | `ui/react-signature`                                                                       | `signature-field` (canvas → PNG data URL)              | **Adapt**                 | Keep the VIPEX storage format; wrap it as a field                           |
| Upload / image                                                 | `file-drop-upload`, `image-drop-upload`                                                    | `upload-field`, `image-field` (with `persisted` files) | **Adapt**                 | Keep the VIPEX drop zones; add the `persisted` contract                     |
| Rich text                                                      | none                                                                                       | Tiptap                                                 | **ORYX-only**             | No need found                                                               |
| Form composer                                                  | none (RHF used directly, about 145 `useState` forms)                                       | FormWizard                                             | **Adopt**                 | See 05                                                                      |
| Multi-step workflow                                            | none                                                                                       | none                                                   | **Missing**               | New `StepWorkflow` (05 §4)                                                  |
| Form read-only mode                                            | none                                                                                       | none                                                   | **Missing**               | Add a `mode: 'create' \| 'edit' \| 'view'` prop                             |
| Unsaved-changes guard                                          | none on web                                                                                | desktop tabs only                                      | **Missing**               | `useUnsavedChangesGuard` using React Router `useBlocker`                    |
| Form dialog                                                    | 94 `*-dialog.tsx` files, each hand-built                                                   | `FormDialog`                                           | **Adopt**                 | Must keep the AGENTS.md dialog rules: own file, lazy if heavy               |
| DataTable (server/client)                                      | `src/components/datatable` (TanStack 8)                                                    | 4 tables (TanStack 9)                                  | **Adapt**                 | See 04                                                                      |
| Draggable table                                                | none (dnd-kit installed)                                                                   | `DraggableDataTable`                                   | **Adopt**                 | Use for ordering (e.g. pickup queue, routes) only where a workflow needs it |
| Editable cells                                                 | dead `datagrid`                                                                            | `editable-cells`                                       | **Adopt**                 | Delete `datagrid`                                                           |
| Virtualization                                                 | `components/virtual.tsx` (off everywhere)                                                  | none                                                   | **Keep VIPEX**            | Turn on by threshold                                                        |
| Column visibility persistence                                  | none                                                                                       | none                                                   | **Missing**               | Store per user and table in versioned `localStorage`                        |
| Row actions / bulk actions                                     | ad hoc per column file                                                                     | display columns plus a `selection` set                 | **Missing** (shared)      | New `shared/actions` with permission checks                                 |
| Page states                                                    | `LoadError`, `FormSkeleton`, ad hoc                                                        | `data-table-states`, `stale-rows-notice`               | **Adopt**                 | Generalize into `shared/feedback`                                           |
| Page header / breadcrumbs                                      | per-page                                                                                   | `shared/navigation`                                    | **Adopt**                 |                                                                             |
| App shell / sidebar                                            | `ui/sidebar` (707) + `navigation.tsx` (1,998)                                              | `workspace-shell`, rail plus panel                     | **Adapt**                 | Navigation generated from the permission catalogue                          |
| Notifications                                                  | sonner                                                                                     | sonner + `notification-sheet`                          | **Keep** sonner           |                                                                             |
| Theme / appearance                                             | Zustand store, 5 recipes, `shadcn-themes.ts`                                               | Zod settings, palette generator, density               | **Adapt**                 | See 02 §1; migrate stored preferences                                       |
| Charts                                                         | recharts 2.15.4 (pinned), `ui/chart`                                                       | recharts-based                                         | **Keep**; upgrade later   | recharts 3 is a major; separate task (10)                                   |
| Print / document layouts                                       | raw tables, `printing` feature                                                             | `document.css`                                         | **Adopt** tokens only     | Never route receipts through DataTable                                      |
| Mobile UI                                                      | `src/components/ui/mobile/`                                                                | —                                                      | **Keep**                  | Web mobile layout only; the native app is untouched                         |
