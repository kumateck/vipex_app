import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm } from 'react-hook-form';
import { FormFields } from '@/shared/forms';
import { inventoryCategoryFormSchema } from '../schemas/inventory-category-form.schema';
import {
  EMPTY_INVENTORY_CATEGORY,
  INVENTORY_CATEGORY_FIELDS,
  inventoryCategoryToFormValues,
  toInventoryCategoryMutationInput,
} from './inventory-category-form';
import {
  toCreateInventoryCategoryPayload,
  toUpdateInventoryCategoryPayload,
} from './inventory-category-payload';

const firstIssue = (input: unknown) =>
  inventoryCategoryFormSchema
    .safeParse(input)
    .error?.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('inventory category form', () => {
  it('sends the same create and update bodies as before', () => {
    const values = inventoryCategoryFormSchema.parse({ name: ' Tools ', description: '' });
    const input = toInventoryCategoryMutationInput(values);
    expect(input).toEqual({ name: ' Tools ', description: '' });
    expect(toCreateInventoryCategoryPayload(input, { companyId: 'c1', createdBy: 'u1' })).toEqual({
      companyId: 'c1',
      createdBy: 'u1',
      name: 'Tools',
    });
    expect(toUpdateInventoryCategoryPayload(input)).toEqual({ name: 'Tools', description: null });
  });

  it('requires a name with the old message', () => {
    expect(firstIssue(EMPTY_INVENTORY_CATEGORY)).toEqual([['name', 'Required']]);
  });

  it('prefills edit values from the record', () => {
    expect(inventoryCategoryToFormValues({ name: 'Tools', description: null })).toEqual({
      name: 'Tools',
      description: '',
    });
  });

  it('renders the name and description fields', () => {
    function Harness() {
      const form = useForm({ defaultValues: EMPTY_INVENTORY_CATEGORY });
      return (
        <FormProvider {...form}>
          <FormFields fields={INVENTORY_CATEGORY_FIELDS} mode="create" />
        </FormProvider>
      );
    }
    const html = renderToStaticMarkup(<Harness />);
    expect(html).toContain('Product category name');
    expect(html).toContain('aria-required="true"');
  });
});
