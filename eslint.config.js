// ESLint v9 flat config for a Bun + TypeScript project
import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/.claude/**',
      '**/dist/**',
      '**/build/**',
      '**/.turbo/**',
      '**/.vercel/**',
      '**/.next/**',
      '**/.expo/**',
      '**/coverage/**',
      'bun.lockb',
      'scripts/generate-routes.ts',
      'apps/web/public/vendor/wacom-stu/**',
    ],
  },
  {
    // Files to lint
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      parser: tsparser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        // Bun test globals
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
    },
    rules: {
      ...js.configs.recommended.rules,
      // TypeScript recommended (non type-aware)
      ...tseslint.configs.recommended.rules,

      // Common tweaks
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'no-undef': 'off', // TS handles undefined vars
      'prefer-const': 'warn',
      'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
    },
  },
  // Design tokens: UI code uses status/semantic tokens (src/shared/theme/tokens.css),
  // not raw Tailwind palette colours. See docs/APPEARANCE_SYSTEM.md "Status colours".
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/server/**',
      'src/**/*.test.{ts,tsx}',
      // Fixed palettes by design: printed card artwork, the always-dark self-service
      // kiosk, the printable QR poster, and commented-out legacy code.
      'src/features/cards/components/cards-grid.tsx',
      'src/features/self-service/**',
      'src/features/branches/pages/branch-self-service-qr-page.tsx',
      'src/features/dashboard/CashierDashboard.tsx',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...['Literal[value=PALETTE]', 'TemplateElement[value.raw=PALETTE]'].map((selector) => ({
          selector: selector.replace(
            'PALETTE',
            '/(^|[\\s:])(bg|text|border|ring|outline|divide|fill|stroke|from|via|to|shadow|decoration|caret|accent|placeholder)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\\d{2,3}/',
          ),
          message:
            'Use a design token (text-status-success, bg-status-warning-surface, bg-status-info-solid, ...) instead of a Tailwind palette colour.',
        })),
      ],
    },
  },
  // TanStack Table is wrapped by src/shared/datatable (engine.ts). Import tables, column types and
  // helpers from '@/shared/datatable' so an upgrade only touches that folder.
  {
    files: ['src/**/*.{ts,tsx}', 'apps/**/*.{ts,tsx}'],
    ignores: ['src/shared/datatable/lib/engine.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@tanstack/react-table',
              message: "Import from '@/shared/datatable' (VxColumnDef, useTable, vxFeatures, ...).",
            },
            {
              name: '@tanstack/table-core',
              message: "Import from '@/shared/datatable'.",
            },
          ],
        },
      ],
    },
  },
  // Optionally, stricter rules for server code
  {
    files: ['src/server/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },
];
