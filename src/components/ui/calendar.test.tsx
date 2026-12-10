import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Calendar } from './calendar';
import { DatePicker } from './date-picker';
import { DateRangePicker } from './date-range-picker';

const month = new Date(2026, 10, 1);
const today = new Date(2026, 10, 12);
const noop = () => {};

describe('Calendar (react-day-picker 10)', () => {
  it('renders a month grid with the selected day marked', () => {
    const html = renderToStaticMarkup(
      <Calendar
        mode="single"
        selected={new Date(2026, 10, 5)}
        month={month}
        today={today}
        autoFocus
      />,
    );
    expect(html).toContain('data-slot="calendar"');
    expect(html).toContain('role="grid"');
    expect(html).toContain('November 2026');
    expect(html.match(/data-selected-single="true"/g)?.length).toBe(1);
  });

  it('marks range start, middle and end', () => {
    const html = renderToStaticMarkup(
      <Calendar
        mode="range"
        selected={{ from: new Date(2026, 10, 3), to: new Date(2026, 10, 6) }}
        month={month}
        today={today}
      />,
    );
    expect(html.match(/data-range-start="true"/g)?.length).toBe(1);
    expect(html.match(/data-range-middle="true"/g)?.length).toBe(2);
    expect(html.match(/data-range-end="true"/g)?.length).toBe(1);
  });

  it('renders month and year dropdowns and disabled days', () => {
    const html = renderToStaticMarkup(
      <Calendar
        mode="single"
        month={month}
        today={today}
        captionLayout="dropdown"
        disabled={(date) => date < new Date(2026, 10, 10)}
      />,
    );
    expect(html.match(/<select/g)?.length).toBe(2);
    expect(html).toContain('>Nov<');
    expect(html).toContain('data-disabled="true"');
  });
});

describe('date picker triggers', () => {
  it('shows the chosen date or the placeholder', () => {
    expect(
      renderToStaticMarkup(<DatePicker date={new Date(2026, 10, 5)} onDateChange={noop} />),
    ).toContain('November 5th, 2026');
    expect(renderToStaticMarkup(<DatePicker onDateChange={noop} />)).toContain('Pick a date');
  });

  it('shows a chosen range', () => {
    const html = renderToStaticMarkup(
      <DateRangePicker
        value={{ from: new Date(2026, 10, 3), to: new Date(2026, 10, 9) }}
        onChange={noop}
      />,
    );
    expect(html).toContain('Nov');
    expect(html).not.toContain('Pick a date range');
  });
});
