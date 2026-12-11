import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm, type DefaultValues } from 'react-hook-form';
import { FormActions } from './components/form-actions';
import { FormErrorBanner } from './components/form-error-banner';
import { FormFields } from './components/form-fields';
import type { FormFieldConfig, FormMode, TextFieldConfig } from './types/form-field';
import { isFieldDisabled, isFieldReadOnly, isFieldVisible } from './utils/field-state';
import { shouldBlockNavigation } from './utils/navigation-guard';
import { parseNumberInput, sanitizeCurrencyInput } from './utils/number-value';
import { readServerFieldErrors } from './utils/server-errors';

type Values = {
  name: string;
  code: string;
  kind: string;
  amount: string;
  notes: string;
  active: boolean;
  dueOn: Date | undefined;
  reason: string;
};

const defaults: DefaultValues<Values> = {
  name: 'Accra Supplies',
  code: 'SUP-1',
  kind: 'local',
  amount: '12.50',
  notes: '',
  active: true,
  dueOn: undefined,
  reason: '',
};

const nameField: FormFieldConfig<Values> = {
  type: 'text',
  name: 'name',
  label: 'Supplier name',
  required: true,
};
const codeField: FormFieldConfig<Values> = {
  type: 'text',
  name: 'code',
  label: 'Code',
  readOnlyIn: ['edit'],
};
const reasonField: FormFieldConfig<Values> = {
  type: 'text',
  name: 'reason',
  label: 'Foreign reason',
  visibleWhen: (values) => values.kind === 'foreign',
};

const fields: FormFieldConfig<Values>[] = [
  nameField,
  codeField,
  {
    type: 'select',
    name: 'kind',
    label: 'Kind',
    options: [
      { value: 'local', label: 'Local' },
      { value: 'foreign', label: 'Foreign' },
    ],
  },
  { type: 'currency', name: 'amount', label: 'Credit limit' },
  { type: 'checkbox', name: 'active', label: 'Active' },
  { type: 'date', name: 'dueOn', label: 'Review date' },
  reasonField,
  { type: 'textarea', name: 'notes', label: 'Notes', description: 'Shown on orders.' },
];

function Harness({ mode, values = defaults }: { mode: FormMode; values?: DefaultValues<Values> }) {
  const form = useForm<Values>({ defaultValues: values });
  return (
    <FormProvider {...form}>
      <FormFields fields={fields} mode={mode} />
    </FormProvider>
  );
}

describe('FormFields', () => {
  it('renders every field type with labels, required marks and a responsive grid', () => {
    const html = renderToStaticMarkup(<Harness mode="create" />);
    for (const label of ['Supplier name', 'Code', 'Kind', 'Credit limit', 'Active', 'Notes']) {
      expect(html).toContain(label);
    }
    expect(html).toContain('md:grid-cols-2');
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('value="Accra Supplies"');
    expect(html).toContain('GH₵');
    expect(html).toContain('Shown on orders.');
  });

  it('never renders a native date input', () => {
    const html = renderToStaticMarkup(<Harness mode="create" />);
    expect(html).not.toContain('type="date"');
    expect(html).not.toContain('type="datetime-local"');
    expect(html).toContain('Pick a date');
  });

  it('hides conditional fields until their condition holds', () => {
    expect(renderToStaticMarkup(<Harness mode="create" />)).not.toContain('Foreign reason');
    const html = renderToStaticMarkup(
      <Harness mode="create" values={{ ...defaults, kind: 'foreign' }} />,
    );
    expect(html).toContain('Foreign reason');
  });

  it('makes fields read-only in view mode and per-field in edit mode', () => {
    const view = renderToStaticMarkup(<Harness mode="view" />);
    expect(view.match(/readOnly=""/g)?.length).toBeGreaterThanOrEqual(3);
    expect(view).not.toContain('aria-required="true"><');
    const edit = renderToStaticMarkup(<Harness mode="edit" />);
    expect(edit.match(/readOnly=""/g)?.length).toBe(1);
  });
});

describe('field state helpers', () => {
  const textField: TextFieldConfig<Values> = { type: 'text', name: 'name', label: 'Name' };
  it('resolves read-only by mode', () => {
    expect(isFieldReadOnly(codeField, 'edit')).toBe(true);
    expect(isFieldReadOnly(codeField, 'create')).toBe(false);
    expect(isFieldReadOnly(nameField, 'view')).toBe(true);
  });

  it('resolves visibility and disabled conditions', () => {
    expect(isFieldVisible(reasonField, { ...defaults, kind: 'foreign' } as Values)).toBe(true);
    expect(isFieldVisible(reasonField, defaults as Values)).toBe(false);
    expect(
      isFieldDisabled({ ...textField, disabledWhen: (v) => v.active }, defaults as Values),
    ).toBe(true);
    expect(isFieldDisabled({ ...textField, disabled: true }, undefined)).toBe(true);
  });
});

describe('readServerFieldErrors', () => {
  it('maps the API envelope details to form field names', () => {
    const error = {
      status: 422,
      data: {
        error: {
          code: 'VALIDATION',
          message: 'Validation failed',
          details: { fields: ['/name: Expected string', '/address/city: Required', 'no path'] },
        },
      },
    };
    const result = readServerFieldErrors(error);
    expect(result.get('name')).toBe('Expected string');
    expect(result.get('address.city')).toBe('Required');
    expect(result.size).toBe(2);
  });

  it('returns nothing for errors without field details', () => {
    expect(readServerFieldErrors(new Error('offline')).size).toBe(0);
    expect(readServerFieldErrors({ data: { error: { message: 'x' } } }).size).toBe(0);
  });
});

describe('shouldBlockNavigation', () => {
  const dirty = { isDirty: true, isSubmitting: false, isSubmitSuccessful: false };
  it('blocks leaving a dirty form', () => {
    expect(shouldBlockNavigation(dirty, '/a/new', '/a')).toBe(true);
  });
  it('allows clean forms, saving, saved forms and same-path changes', () => {
    expect(shouldBlockNavigation({ ...dirty, isDirty: false }, '/a/new', '/a')).toBe(false);
    expect(shouldBlockNavigation({ ...dirty, isSubmitting: true }, '/a/new', '/a')).toBe(false);
    expect(shouldBlockNavigation({ ...dirty, isSubmitSuccessful: true }, '/a/new', '/a')).toBe(
      false,
    );
    expect(shouldBlockNavigation(dirty, '/a/new', '/a/new')).toBe(false);
  });
});

describe('parseNumberInput', () => {
  it('stores numbers, null for empty and keeps junk for Zod to reject', () => {
    expect(parseNumberInput('12.50')).toBe(12.5);
    expect(parseNumberInput('  ')).toBeNull();
    expect(parseNumberInput('1e')).toBe('1e');
  });
});

describe('sanitizeCurrencyInput', () => {
  it('keeps a decimal string with at most two decimals and no float conversion', () => {
    expect(sanitizeCurrencyInput('12.345')).toBe('12.34');
    expect(sanitizeCurrencyInput('GH₵ 1,250.5')).toBe('1250.5');
    expect(sanitizeCurrencyInput('.5')).toBe('0.5');
    expect(sanitizeCurrencyInput('1.2.3')).toBe('1.23');
    expect(sanitizeCurrencyInput('')).toBe('');
  });
});

describe('FormActions and FormErrorBanner', () => {
  const noop = () => {};
  it('labels the submit by mode and hides it in view mode', () => {
    expect(
      renderToStaticMarkup(<FormActions mode="create" isSubmitting={false} onCancel={noop} />),
    ).toContain('Create');
    expect(
      renderToStaticMarkup(<FormActions mode="edit" isSubmitting onCancel={noop} />),
    ).toContain('disabled');
    const view = renderToStaticMarkup(
      <FormActions mode="view" isSubmitting={false} onCancel={noop} />,
    );
    expect(view).toContain('Back');
    expect(view).not.toContain('type="submit"');
  });

  it('shows the server message as an alert only when there is one', () => {
    expect(renderToStaticMarkup(<FormErrorBanner message={null} />)).toBe('');
    expect(renderToStaticMarkup(<FormErrorBanner message="Name already used" />)).toContain(
      'role="alert"',
    );
  });
});

describe('custom field and submitting label', () => {
  it('renders a custom control inside the label and required frame', () => {
    const custom: FormFieldConfig<Values> = {
      type: 'custom',
      name: 'code',
      label: 'Product',
      required: true,
      render: ({ id, value, disabled }) => (
        <output id={id} data-disabled={String(disabled)}>
          {String(value)}
        </output>
      ),
    };
    function Harness() {
      const form = useForm<Values>({ defaultValues: defaults });
      return (
        <FormProvider {...form}>
          <FormFields fields={[custom]} mode="create" disabled />
        </FormProvider>
      );
    }
    const html = renderToStaticMarkup(<Harness />);
    expect(html).toContain('Product');
    expect(html).toContain('SUP-1');
    expect(html).toContain('data-disabled="true"');
    expect(html).toContain('*');
  });

  it('shows the submitting label and honours submitDisabled', () => {
    const noop = () => {};
    const saving = renderToStaticMarkup(
      <FormActions
        mode="create"
        isSubmitting
        onCancel={noop}
        submitLabel="Create"
        submittingLabel="Creating..."
      />,
    );
    expect(saving).toContain('Creating...');
    const locked = renderToStaticMarkup(
      <FormActions mode="create" isSubmitting={false} submitDisabled onCancel={noop} />,
    );
    expect(locked.match(/disabled=""/g)?.length).toBe(1);
  });
});
