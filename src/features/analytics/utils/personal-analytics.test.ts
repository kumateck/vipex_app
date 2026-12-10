import { describe, expect, it } from 'bun:test';
import type { PersonalAnalyticsReport } from '@/shared/reporting';
import { toPersonalAnalytics } from './personal-analytics';

const report: PersonalAnalyticsReport = {
  filters: { from: '2026-12-01', to: '2026-12-07' },
  generatedAt: '',
  parcels: { booked: 4, received: 3, handedOver: 2 },
  takings: {
    payments: 3,
    grossPsw: 15_000,
    netPsw: 13_500,
    taxPsw: 1_500,
    byMethod: [
      { method: 0, label: 'Cash', payments: 2, grossPsw: 10_000 },
      { method: 4, label: 'Credit', payments: 1, grossPsw: 0 },
      { method: 1, label: 'MTN MoMo', payments: 1, grossPsw: 5_000 },
    ],
  },
  shifts: { sessions: 2, completed: 1 },
  deliveries: { assigned: 5, completed: 4, returned: 1 },
  calls: { made: 3, madeAnswered: 2, answered: 1 },
};

describe('personal analytics figures', () => {
  it('keeps the counts and charts takings by method in cedis, without empty methods', () => {
    const data = toPersonalAnalytics(report);
    expect(data.parcels).toEqual({ booked: 4, received: 3, handedOver: 2 });
    expect(data.takings).toEqual({
      payments: 3,
      grossPsw: 15_000,
      byMethod: [
        { label: 'Cash', value: 100 },
        { label: 'MTN MoMo', value: 50 },
      ],
    });
    expect(data.calls).toEqual({ made: 3, madeAnswered: 2, answered: 1 });
  });
});
