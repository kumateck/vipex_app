import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { SectionTabs } from './section-tabs';

describe('SectionTabs', () => {
  const html = renderToStaticMarkup(
    <SectionTabs
      label="Board sections"
      tabs={[
        { value: 'warnings', label: 'Warning queue', count: 3, content: <p>warnings table</p> },
        { value: 'trips', label: 'Active trips', count: 0, content: <p>trips table</p> },
      ]}
    />,
  );

  test('shows one tab per section with the list named', () => {
    expect(html).toContain('aria-label="Board sections"');
    expect(html).toContain('Warning queue');
    expect(html).toContain('Active trips');
  });

  test('only the first section is shown at first', () => {
    expect(html).toContain('warnings table');
    expect(html).not.toContain('trips table');
  });

  test('a count above zero shows as a badge; zero shows none', () => {
    expect(html).toContain('>3</span>');
    expect(html).not.toContain('>0</span>');
  });
});
