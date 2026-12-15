import { expect, test } from 'bun:test';
import { reportText } from './report-text';

test('cleans UUID and CUID references in descriptive text while retaining business references', () => {
  expect(reportText('Booking KUD9497337N · D4467767VEU')).toBe('Booking KUD9497337N · D4467767VEU');
  expect(reportText('By mpqeapj0yqt88t8zkpvigiqs for 92dde01d-86dd-4411-be6e-728f6b40a921')).toBe(
    'By — for —',
  );
});
