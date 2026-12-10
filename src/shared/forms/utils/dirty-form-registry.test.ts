import { describe, expect, it } from 'bun:test';
import { createDirtyFormRegistry } from './dirty-form-registry';
import { isUnsavedFormState, shouldBlockRouteChange } from './navigation-guard';

describe('dirty form registry', () => {
  it('reports dirty forms until they are cleaned or unmounted', () => {
    const registry = createDirtyFormRegistry();
    expect(registry.hasDirtyForms()).toBe(false);
    registry.setDirty('a', true);
    registry.setDirty('b', true);
    expect(registry.hasDirtyForms()).toBe(true);
    registry.setDirty('a', false);
    expect(registry.hasDirtyForms()).toBe(true);
    registry.remove('b');
    expect(registry.hasDirtyForms()).toBe(false);
  });

  it('answers per dialog scope, including forms in nested dialogs', () => {
    const registry = createDirtyFormRegistry();
    registry.setDirty('page-form', true);
    expect(registry.hasDirtyForms('outer')).toBe(false);
    registry.setDirty('nested-form', true, ['outer', 'inner']);
    expect(registry.hasDirtyForms('outer')).toBe(true);
    expect(registry.hasDirtyForms('inner')).toBe(true);
    expect(registry.hasDirtyForms('other')).toBe(false);
  });

  it('notifies subscribers only when the answer can change', () => {
    const registry = createDirtyFormRegistry();
    let calls = 0;
    const unsubscribe = registry.subscribe(() => {
      calls += 1;
    });
    const scopes = ['dialog'];
    registry.setDirty('a', true, scopes);
    registry.setDirty('a', true, scopes);
    registry.setDirty('b', false);
    registry.remove('missing');
    expect(calls).toBe(1);
    registry.setDirty('a', false);
    expect(calls).toBe(2);
    unsubscribe();
    registry.setDirty('a', true);
    expect(calls).toBe(2);
  });
});

describe('leave guard rules', () => {
  it('counts a form as unsaved only while dirty and not saving or just saved', () => {
    const base = { isDirty: true, isSubmitting: false, isSubmitSuccessful: false };
    expect(isUnsavedFormState(base)).toBe(true);
    expect(isUnsavedFormState({ ...base, isDirty: false })).toBe(false);
    expect(isUnsavedFormState({ ...base, isSubmitting: true })).toBe(false);
    expect(isUnsavedFormState({ ...base, isSubmitSuccessful: true })).toBe(false);
  });

  it('blocks a route change only when a form is dirty and the path changes', () => {
    expect(shouldBlockRouteChange(true, '/a', '/b')).toBe(true);
    expect(shouldBlockRouteChange(true, '/a', '/a')).toBe(false);
    expect(shouldBlockRouteChange(false, '/a', '/b')).toBe(false);
  });
});
