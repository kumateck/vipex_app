import { describe, expect, test } from 'bun:test';
import { reportCsvSections } from './report-csv';

describe('reportCsvSections', () => {
  const section = { heading: 'Branches', headers: ['Branch', 'Parcels'], rows: [['Accra', '3']] };

  test('puts the summary figures first, then every table', () => {
    const sections = reportCsvSections({
      summary: [{ label: 'Parcels', value: '3' }],
      sections: [section, { ...section, heading: 'Routes' }],
    } as never);
    expect(sections.map((item) => item.heading)).toEqual(['Summary', 'Branches', 'Routes']);
    expect(sections[0]).toEqual({
      heading: 'Summary',
      headers: ['Figure', 'Value'],
      rows: [['Parcels', '3']],
    });
  });

  test('has no summary section when the report has no figures', () => {
    expect(reportCsvSections({ summary: [], sections: [section] } as never)).toEqual([section]);
  });
});
