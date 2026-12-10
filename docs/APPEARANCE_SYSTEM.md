# Appearance System (Current Implementation)

This document describes the current appearance implementation on the `feat/vipex-design-system-v2` modernization branch (Phase 1, token foundation). See `docs/modernization/MASTER_PLAN.md` for the programme.

> **Correction:** earlier versions of this document listed `vega` as the default style and the style recipes under `styles/shadcn-style-recipes/`. The actual default before this change was `mira`, and the recipes lived in `apps/web/src/shadcn-style-recipes/`. Both are superseded below.

## Scope

The appearance system controls:

- Theme mode (`dark`, `light`, `system`)
- Style preset (`vipex`, `vega`, `nova`, `maia`, `lyra`, `mira`)
- Density (`compact`, `comfortable`)
- Reduce motion (on or off)
- Body font size (12–20 px, default 12) and header font size (12–24 px, default 14)
- Navigation layout (`classic`, `workspace`); see `NAVIGATION_SHELL.md`
- Base color
- Theme color
- Chart color
- Radius preset
- Body font preset
- Heading font preset

All settings apply instantly across the app and persist in browser storage. They are per browser (per desktop install), not per user account.

## Location text in tables

Web and desktop location, branch, workplace, source, destination, and route columns use a
bounded width and wrap at spaces or within an unbroken name. The shared DataTable renderer
applies this policy to both normal and virtualized rows; virtualized rows measure their actual
height so wrapped text remains visible. Native tables using the shared `Table` primitives
mark location-related string headers and apply the same wrapping to those columns, including
reports and attendance. Non-location columns retain their existing layout. Tables built with the shared `ServerDataTable` / `ClientDataTable` (`data-wrap="words"`) are exempt: they wrap between words and scroll sideways (see `docs/DATATABLE.md`). Location management
lists identify the location-name column explicitly even though its header is **Name**.
The policy changes table text layout, with no API, permission, print-template, or mobile-native
layout change. QA: verify long names remain fully readable without widening the table across
parcel lists, location/inventory lists, reports, attendance, and user workplaces; test both
virtualized and nonvirtualized tables, narrow windows, and dark/light styles. See automated
coverage in `tests/utils/parcel-table-layout.spec.tsx`.

## Source Files

- `src/stores/appearance-store.ts`: Zustand store and types
- `src/stores/appearance-normalize.ts`: defaults, validation and the v3 migration
- `src/components/providers/theme.tsx`: applies settings to the document
- `src/shared/theme/`: shared design-system foundation
  - `tokens.css`: interface, surface, status and document tokens, plus the Tailwind `@theme` mapping
  - `interface-tokens.ts`: runtime density tokens
  - `style-recipes.ts`: on-demand recipe loader
  - `apply-appearance.ts`: DOM writers used by the provider
  - `recipes/style-{vega,nova,maia,lyra,mira}.css`: shadcn style recipes
  - `recipes/style-vipex.css`: VIPEX workspace style (layered on Mira)
- `src/features/appearance/shadcn-appearance.ts`, `shadcn-themes.ts`, `config.ts`
- `src/features/appearance/components/appearance-interface-settings.tsx`
- `src/pages/(private)/settings/appearance/page.tsx`
- `apps/web/src/globals.css`: the single CSS entry. `styles/globals.css` is now only a compatibility import of it, kept for `components.json` tooling and the legacy Bun bundler.

## Persistence

Store key: `vipex-appearance-storage` (Zustand `persist`, **version 3**). It is not cleared on logout.

Persisted values: `theme`, `style`, `baseColor`, `themeColor`, `chartColor`, `radius`, `font`, `heading`, `density`, `reduceMotion`, `navigationLayout`, `uiFontSize`, `headerFontSize`.

Defaults:

- `theme: dark`
- `style: vipex`
- `baseColor: neutral`
- `themeColor: amber`
- `chartColor: blue`
- `radius: default`
- `font: geist`
- `heading: geist`
- `density: compact`
- `reduceMotion: false`
- `navigationLayout: classic`
- `uiFontSize: 12` (px)
- `headerFontSize: 14` (px)

Hydration and migration:

- Persisted values are normalized; invalid values fall back to defaults.
- Legacy `shape` values map to `radius`.
- Font sizes are rounded to whole pixels and clamped (body 12–20, header 12–24); missing or invalid values use the defaults. Saved v3 states without them get 12 / 14.
- **v2 → v3:** users whose saved style is `mira` (the previous default) move to `vipex`, which is built on Mira. Users who chose any other style keep it. Colours, fonts and theme mode are unchanged. A user can select Mira again; it is not migrated a second time.

## Runtime Application

`ThemeProvider` applies settings in three effects:

1. **Colour and typography.** Resolves the theme (system follows `prefers-color-scheme`), sets the `html` class, writes the merged shadcn CSS variables and font tokens, and sets the diagnostic attributes `data-style`, `data-base-color`, `data-theme-color`, `data-chart-color`, `data-radius`, `data-font` and `data-heading`.
2. **Interface.** Writes the density tokens (`--control-height*`, `--table-*`, `--card-padding`, `--layout-gap`, `--page-padding`) and the typography tokens (`--ui-font-size`, `--ui-line-height`, `--heading-font-size`, `--heading-line-height`), and sets `data-density` and `data-motion` on `html`.
3. **Style recipe.** Loads the recipe CSS for the selected style, then swaps the body classes. `vipex` sets `style-mira style-vipex`; the other styles set `style-<name>`.

### On-demand style recipes

Each recipe is about 220 kB of CSS. Only the active recipe is downloaded.

- `apps/web/src/main.tsx` reads the hydrated store and loads the saved recipe **before the first render**, so there is no flash of unstyled components.
- If the recipe chunk fails to load, the app still renders (default component styles) and the error is logged.
- The appearance settings page no longer shows style previews, so it loads only the active recipe like every other page.
- Each recipe file uses `@reference` to `apps/web/src/globals.css` and wraps its rules in `@layer components`, so Tailwind utilities still override recipe rules.

Measured on the production build:

| Asset                         | Before                       | After                                     |
| ----------------------------- | ---------------------------- | ----------------------------------------- |
| Main CSS (`index-*.css`)      | 1,210.67 kB (104.88 kB gzip) | 180.86 kB (27.99 kB gzip)                 |
| First-load CSS, default style | 1,210.67 kB                  | about 408 kB (181 + Mira 220 + VIPEX 7.5) |

## Design tokens (`src/shared/theme/tokens.css`)

| Group    | Tokens                                                                                                                                    | Tailwind utilities                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Density  | `--control-height`, `-sm`, `-xs`, `-lg`; `--table-head-height`; `--table-cell-x/y`; `--card-padding`; `--layout-gap`; `--page-padding`    | `h-control`, `h-control-sm`, `size-control`, `h-table-head`, `px-cell-x`, `py-cell-y`, `p-card`, `gap-layout`, `p-page`           |
| Fields   | `--field-height`, `--field-height-sm`: 36 / 32 px in every style; the VIPEX style sets them to `--control-height` / `--control-height-sm` | `h-field`, `h-field-sm`                                                                                                           |
| Type     | `--ui-font-size`, `--ui-line-height` (Body font size setting); `--heading-font-size`, `--heading-line-height` (Header font size setting)  | `text-ui`; in the VIPEX style also `text-xs`/`text-sm`/`text-base`/`text-lg` (see below)                                          |
| Surfaces | `--canvas`, `--surface`, `--surface-border`, `--rail`, `--hover`, `--selected`, `--focus`                                                 | `bg-canvas`, `bg-surface`, `border-surface-border`, `bg-rail`, `bg-hover`, `bg-selected`, `ring-focus`                            |
| Status   | `--status-{success,warning,danger,info,neutral,accent}`, each with `-surface` and `-solid`; `--status-on-solid`                           | `text-status-success`, `bg-status-success-surface`, `bg-status-success-solid`, `border-status-success/40`, `text-status-on-solid` |
| Document | `--doc-font-size`, `--doc-line-height`, `--doc-heading-size`, `--doc-gap`                                                                 | none (for print templates; not density-scaled)                                                                                    |

Density values:

| Token                                | Compact         | Comfortable     |
| ------------------------------------ | --------------- | --------------- |
| Control height                       | 30 px           | 36 px           |
| Small / extra-small / large controls | 26 / 22 / 36 px | 32 / 26 / 42 px |
| Table header height                  | 34 px           | 40 px           |
| Table cell padding (x / y)           | 10 / 6 px       | 12 / 10 px      |
| Card padding                         | 16 px           | 20 px           |

Surface and status colours are derived from the active shadcn palette with `color-mix`, so every base and theme colour combination keeps working.

## Status colours

UI code uses status tokens, not Tailwind palette colours (`text-green-600`, `bg-amber-500/10`, and so on). The tokens adapt to light and dark mode, so `dark:` colour overrides are not needed.

| Role                 | Class                                         | Use                                                                                         |
| -------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Text and icons       | `text-status-<s>`                             | Labels, icons, amounts. At least 4.5:1 on cards and on the matching surface in both themes. |
| Tinted surface       | `bg-status-<s>-surface`                       | Callouts, soft badges.                                                                      |
| Border               | `border-status-<s>` or `border-status-<s>/40` | Callout and outline-badge borders.                                                          |
| Solid fill           | `bg-status-<s>-solid`                         | Legend dots, presence dots, filled badges. The same in both themes.                         |
| Text on a solid fill | `text-status-on-solid`                        | White. Passes on every solid **except warning**, which is for dots only.                    |

`<s>` is one of `success`, `warning`, `danger`, `info`, `neutral`, `accent`. Accent (violet) is for a distinct special state that is not good or bad.

Current assignments:

| Where                                                                                                                                             | Mapping                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parcel payment legends and dots (super search, processed consignments, sender payments, receiver cashier, waiting pickup, call-centre assignment) | Exempt → accent; Paid / Sender Pay → success; To Be Paid / Receiver Pay → warning; Partial → info                                                 |
| "Paid by" badges (super search)                                                                                                                   | S (sender) → info solid; R (receiver) → danger solid. The colours are unchanged; danger here only keeps the existing red.                         |
| User status badges                                                                                                                                | Active → success; Invited → info; Removed and Blocked → danger (formerly rose and red); Inactive → neutral; Suspended → warning; Pending → accent |
| IT support tickets                                                                                                                                | Open → info; In progress → warning; Pending user → accent; Resolved → success; Closed → neutral                                                   |
| Communication events calendar                                                                                                                     | Meeting → warning; other events → accent                                                                                                          |
| Callouts (warnings, "What should happen", meeting notices, amount corrections)                                                                    | warning or success surface, border and text                                                                                                       |

**Exempt (fixed palettes by design):** customer card artwork (`cards-grid.tsx`), the self-service kiosk (always dark, brand colours), the printable branch QR poster, and the commented-out `CashierDashboard.tsx`. Test files are also exempt.

**Enforcement:** ESLint `no-restricted-syntax` in `eslint.config.js` rejects palette colour classes in string literals and template strings under `src/` (except `src/server`, tests and the exempt files). It runs as part of `bun run lint`; `package.json` is unchanged.

Visible changes from the replacement:

- Status colours now come from one scale per state, so a few shades shift slightly (for example the Partial dot is bluer, and the Paid dot slightly darker).
- Removed and Blocked users share the danger colour.
- Light-mode text in chat meeting notices and some contact-list labels was previously pale text designed for dark mode; it is now readable in light mode.
- `cn()` keeps `text-ui` next to colour classes (see `NAVIGATION_SHELL.md`).

## VIPEX style (`recipes/style-vipex.css`)

An ORYX-inspired workspace style layered on Mira. It changes:

- buttons: density-token heights and the `text-ui` size;
- text fields, selects and comboboxes: the shared `Input`, `SelectTrigger`, `SelectSearchable`, `SearchableSelect` and `InputGroup` use `h-field`, which the VIPEX style ties to the density control height (30 px compact, 36 px comfortable). Other styles keep 36 px;
- cards: `bg-surface` with a `surface-border` border instead of a ring, no shadow, density padding;
- tables: tinted header row, muted semibold header labels, density cell padding, hover and selected tokens;
- tabs: control-height list;
- page background: `--canvas` (slightly offset from card surfaces).
- type scale: Tailwind's text sizes follow the font size settings.

| Class                                                    | VIPEX value                 | Default |
| -------------------------------------------------------- | --------------------------- | ------- |
| `text-sm` (most body text)                               | Body size                   | 12 px   |
| `text-xs` (hints, secondary)                             | Body − 1 px (minimum 10 px) | 11 px   |
| `text-base`                                              | Body + 2 px                 | 14 px   |
| `text-lg`, card / dialog / alert / sheet / drawer titles | Header size                 | 14 px   |
| `text-xl` and larger (display figures)                   | unchanged                   | —       |

Density and the font size settings only affect the VIPEX style and anything using the token utilities. The other five styles keep their fixed sizes; the page says so when another style is selected.

**Visible change:** in the VIPEX style, body text defaults to 12 px (it was 14 px for `text-sm` and 13 px for `text-ui`), hints to 11 px, and titles to 14 px.

Explicit utility classes on a component (for example `h-9`) still override the recipe and the field height, as before. Native fields in the inventory pages, the super-search disposition select, the sticker-copies input and the help search box use `h-field`, so they follow density too.

> **Correction (2026-11-12):** the first version of this section said inputs followed density. They did not. `ui/input.tsx` and the select and combobox triggers hard-coded `h-9`, a utility that overrides the recipe, so only buttons, tables, cards and tabs changed size. This is fixed by the `--field-height` token. `cn()` now also recognises the density spacing tokens (`h-field`, `h-control`, `p-card`, …), so `cn('h-field', 'h-9')` keeps `h-9`.

## Reduce motion

`data-motion="reduce"` on `html` shortens all animations and transitions to 0.01 ms. It is controlled by the **Reduce animations and transitions** setting. The operating system's `prefers-reduced-motion` preference applies the same reduction automatically (since 2026-12-06), whatever the setting.

## Keyboard focus

`--focus` mixes 70% of the foreground into the background, so the focus colour stays at least 3:1 against the page in every base colour, accent and mode (WCAG 2.2, 1.4.11; tested in `status-contrast.test.ts`). In the VIPEX style, buttons show a 2 px `ring-focus` ring with a 1 px offset, and inputs, textareas, select triggers, checkboxes, switches, radio items, tabs, comboboxes and links show a 2 px `--focus` outline, only for keyboard focus (`:focus-visible`).

## Text on solid status fills

White text (`text-status-on-solid`) passes on every solid fill except warning, which is a light amber. Text on `bg-status-warning-solid` uses `text-status-on-warning-solid` (dark), as the CS call-sender badge does.

## Token Merge Rules

Implemented in `src/features/appearance/shadcn-appearance.ts`. Merge order:

1. Base color tokens
2. Theme color tokens
3. Chart color override (`chart-1` through `chart-5`)
4. Radius application. Light and dark share the resolved radius; `lyra` forces radius `none`.

## Fonts and Typography

`@font-face` rules for Geist, Inter Variable and Manrope Variable are in `apps/web/src/globals.css`.

- `--font-sans` is used for body and general UI text.
- `--font-heading` is used for `h1`–`h6` and title slots (`card-title`, `dialog-title`, `alert-dialog-title`, `sheet-title`, `drawer-title`, `table-head`, `field-legend`).

## Appearance Page

Route: `/settings/appearance`. The page file is a thin wrapper around `AppearanceSettings` (`src/features/appearance/components/appearance-settings/`), laid out like ORYX: a 760 px column of grouped setting rows (label and hint on the left, control on the right; stacked on narrow screens).

1. **Typography and density:** Body font size (px), Header font size (px), Density, Corner radius, Body font, Header font. Font size fields apply while typing when the value is in range and clamp when the field loses focus.
2. **Live preview:** a sample card that shows the heading, body text and the current values.
3. **Visual style:** Mode (System / Light / Dark); Style, Accent (theme colour), Base colour and Chart colour, with colour swatches; Navigation layout.
4. **Advanced** (collapsed): Reduce motion (Off / On). **Reset to default** restores every appearance setting, including font sizes and the Classic navigation layout.

The settings are the existing VIPEX ones plus the two font sizes. ORYX's other options (contrast, separate light/dark profiles, pointer cursors, font smoothing, code font) are not included.

Source: `appearance-settings.tsx`, `typography-density-section.tsx`, `interface-preview.tsx`, `visual-style-section.tsx`, `advanced-section.tsx`, `setting-row.tsx`, `option-select.tsx`, `font-size-input.tsx`; state in `hooks/use-appearance-settings.ts`; swatches in `utils/color-swatches.ts`.

## Clients

- **Web:** all of the above.
- **Desktop (Electron):** loads the web app from its URL, so it gets the same behaviour, including on-demand recipes. Settings are stored per desktop install.
- **Native mobile app:** not affected. It does not use this CSS or store.

## Validation

```bash
bun run routes:generate && bun run lint && bun run typecheck
```

```bash
bun test ./src/shared/theme ./src/stores
```

```bash
bun run build:web
```

QA scenarios:

1. With no saved settings, the app opens in dark mode with the VIPEX style, compact density, and 30 px default buttons.
2. A saved v2 state with `style: mira` opens as VIPEX and keeps its saved colours and theme.
3. A saved non-Mira style (e.g. Lyra) loads only that recipe; `style-vipex` is absent.
4. Switching to Comfortable raises the default button **and text field** height from 30 px to 36 px and widens table cell padding. With another style (for example Lyra), fields stay 36 px.
5. Reduce motion stops dialog and accordion animations.
6. The appearance page shows the setting rows; choosing another Style loads it immediately.
7. Production build: only `index`, `style-mira` and `style-vipex` CSS load for the default style.
8. The super-search payment legend shows four distinct dots (Exempt, Paid, To Be Paid, Partial) in light and dark mode.
9. Help guide callouts (warning note, "What should happen") are readable in light and dark mode.
10. Adding `text-red-600` to a component under `src/features` fails `bun run lint`.
11. With no saved settings, body text is 12 px and card titles are 14 px. Setting Body 14 / Header 18 updates the whole app immediately; typing 30 clamps to 20 when the field loses focus.
12. Reset to default returns to 12 / 14 px, Compact, Classic navigation.

Automated: `src/shared/theme/interface-tokens.test.ts`, `src/shared/theme/status-contrast.test.ts` (4.5:1 for every status in both themes), `src/shared/theme/typography-tokens.test.ts`, `src/stores/appearance-normalize.test.ts`.
