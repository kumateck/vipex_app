import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { CallContactTabs } from './call-contact-tabs';

test.each(['uncontacted', 'contacted'] as const)('marks the %s call list as active', (value) => {
  const markup = renderToStaticMarkup(
    <CallContactTabs value={value} onChange={() => {}} disabled={false} />,
  );
  const active = markup.match(/<button[^>]*aria-selected="true"[^>]*>([^<]+)</);
  expect(active?.[1]?.toLowerCase()).toBe(value);
  expect(markup).toContain('Uncontacted');
  expect(markup).toContain('Contacted');
});
