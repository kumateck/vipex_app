import { describe, expect, test } from 'bun:test';
import {
  getNextSelfServiceStage,
  getPreviousSelfServiceStage,
  getSelfServiceProgress,
} from './self-service-flow';

describe('self-service flow', () => {
  test('keeps the single path after the choice step', () => {
    expect(getNextSelfServiceStage('sender', '', 0)).toBe('choice');
    expect(getNextSelfServiceStage('choice', 'single', 0)).toBe('receiver');
    expect(getNextSelfServiceStage('parcel', 'single', 0)).toBe('review');
    expect(getPreviousSelfServiceStage('receiver', 0)).toBe('choice');
    expect(getPreviousSelfServiceStage('choice', 0)).toBe('sender');
  });

  test('opens the receiver editor first, then the list once a receiver is saved', () => {
    expect(getNextSelfServiceStage('choice', 'multiple', 0)).toBe('receiver-entry');
    expect(getNextSelfServiceStage('choice', 'multiple', 2)).toBe('receivers');
    expect(getNextSelfServiceStage('receiver-entry', 'multiple', 1)).toBe('receivers');
    expect(getNextSelfServiceStage('receivers', 'multiple', 2)).toBe('group-review');
  });

  test('goes back from the receiver editor to the list, or to the choice when empty', () => {
    expect(getPreviousSelfServiceStage('receiver-entry', 0)).toBe('choice');
    expect(getPreviousSelfServiceStage('receiver-entry', 2)).toBe('receivers');
    expect(getPreviousSelfServiceStage('receivers', 2)).toBe('choice');
    expect(getPreviousSelfServiceStage('group-review', 2)).toBe('receivers');
  });

  test('shows progress for the chosen path', () => {
    expect(getSelfServiceProgress('review', 'single')).toEqual({ position: 6, total: 6 });
    expect(getSelfServiceProgress('receiver-entry', 'multiple')).toEqual({
      position: 3,
      total: 4,
    });
    expect(getSelfServiceProgress('choice', '')).toEqual({ position: 2, total: 6 });
  });
});
