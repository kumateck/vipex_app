import { describe, expect, test } from 'bun:test';
import { buildPersonalAnalyticsReport } from './service';

const counts = {
  parcelsBooked: 4,
  parcelsReceived: 3,
  parcelsHandedOver: 2,
  shiftSessions: 2,
  shiftsCompleted: 1,
  deliveriesAssigned: 5,
  deliveriesCompleted: 4,
  deliveriesReturned: 1,
  callsMade: 3,
  callsMadeAnswered: 2,
  callsAnswered: 1,
};

describe('personal analytics report', () => {
  test('totals takings across methods and labels each method', () => {
    const report = buildPersonalAnalyticsReport(
      { from: '2026-12-01', to: '2026-12-07' },
      counts,
      [
        { method: 0, payments: 2, grossPsw: '10000', netPsw: '9000', taxPsw: '1000' },
        { method: 1, payments: 1, grossPsw: 5000, netPsw: 4500, taxPsw: 500 },
      ],
      new Date('2026-12-08T00:00:00Z'),
    );
    expect(report.takings).toEqual({
      payments: 3,
      grossPsw: 15000,
      netPsw: 13500,
      taxPsw: 1500,
      byMethod: [
        { method: 0, label: 'Cash', payments: 2, grossPsw: 10000 },
        { method: 1, label: 'MTN MoMo', payments: 1, grossPsw: 5000 },
      ],
    });
    expect(report.parcels).toEqual({ booked: 4, received: 3, handedOver: 2 });
    expect(report.deliveries).toEqual({ assigned: 5, completed: 4, returned: 1 });
    expect(report.calls).toEqual({ made: 3, madeAnswered: 2, answered: 1 });
    expect(report.filters).toEqual({ from: '2026-12-01', to: '2026-12-07' });
  });

  test('reports zero takings when the user took no payments', () => {
    const report = buildPersonalAnalyticsReport({ from: 'a', to: 'b' }, counts, []);
    expect(report.takings).toMatchObject({ payments: 0, grossPsw: 0, byMethod: [] });
  });
});
