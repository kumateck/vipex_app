import { describe, expect, it } from 'bun:test';
import { locationTypeLabel, thresholdSourceLabel } from './inventory-status-labels';

describe('inventory location and reorder labels', () => {
  it('labels location types as the stock pages did', () => {
    expect(locationTypeLabel(0)).toBe('Main Store');
    expect(locationTypeLabel(1)).toBe('Branch Store');
    expect(locationTypeLabel(2)).toBe('Consumption Location');
    expect(locationTypeLabel(9)).toBe('Unknown');
  });

  it('names the reorder rule that set the thresholds', () => {
    expect(thresholdSourceLabel('location_override')).toBe('Location override');
    expect(thresholdSourceLabel('branch_location_type')).toBe('Branch + type');
    expect(thresholdSourceLabel('product_default')).toBe('Product default');
  });
});
