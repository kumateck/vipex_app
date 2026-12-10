import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { useForm } from 'react-hook-form';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { NavigationLeaveGuard } from './navigation-leave-guard';
import { UnsavedChangesPrompt } from './unsaved-changes-prompt';

function GuardedForm() {
  const form = useForm({ defaultValues: { name: '' } });
  return (
    <form>
      <input {...form.register('name')} />
      <UnsavedChangesPrompt control={form.control} />
    </form>
  );
}

describe('UnsavedChangesPrompt and NavigationLeaveGuard', () => {
  it('mounts inside the data router the app uses, closed until a navigation is blocked', () => {
    const router = createMemoryRouter([
      {
        path: '/',
        element: (
          <>
            <GuardedForm />
            <NavigationLeaveGuard />
          </>
        ),
      },
    ]);
    const html = renderToStaticMarkup(<RouterProvider router={router} />);
    expect(html).toContain('name="name"');
    expect(html).not.toContain('Leave without saving?');
  });
});
