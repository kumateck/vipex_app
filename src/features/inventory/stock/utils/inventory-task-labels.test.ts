import { describe, expect, it } from 'bun:test';
import { taskStatus, taskTypeLabel } from './inventory-task-labels';

describe('inventory task labels', () => {
  it('names every status and type', () => {
    expect(taskStatus(0)).toEqual({ label: 'Open', tone: 'info' });
    expect(taskStatus(1).label).toBe('In progress');
    expect(taskStatus(2).tone).toBe('success');
    expect(taskStatus(3).label).toBe('Cancelled');
    expect([0, 1, 2, 3].map(taskTypeLabel)).toEqual(['Pick', 'Pack', 'Dispatch', 'Cycle count']);
  });

  it('shows unknown values as their number, as the page did before', () => {
    expect(taskStatus(9)).toEqual({ label: '9', tone: 'neutral' });
    expect(taskTypeLabel(7)).toBe('7');
  });
});
