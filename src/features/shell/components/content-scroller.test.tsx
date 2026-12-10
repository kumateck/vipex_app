import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { ContentScroller } from './content-scroller';

const root = join(import.meta.dir, '../../../..');
const source = (path: string) => readFileSync(join(root, path), 'utf8');

describe('ContentScroller', () => {
  it('renders the page landmark as a vertical and horizontal scroller', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ContentScroller className="rounded-xl">page</ContentScroller>
      </MemoryRouter>,
    );
    expect(html).toStartWith('<main id="main-content" tabindex="-1"');
    expect(html).toContain('overflow-y-auto');
    expect(html).toContain('min-h-0');
    expect(html).toContain('rounded-xl');
  });

  it('renders a div when a parent already provides the main landmark', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ContentScroller as="div">page</ContentScroller>
      </MemoryRouter>,
    );
    expect(html).toStartWith('<div id="main-content"');
    expect(html).not.toContain('<main');
  });
});

/**
 * The window never scrolls, so each signed-in layout must give pages a scroller. Pages lost the
 * ability to scroll under the classic layout when they moved from ScrollableWrapper to PageShell.
 */
describe('page scrolling contract', () => {
  it('keeps the window fixed', () => {
    expect(source('apps/web/src/index.css')).toMatch(/body\s*\{[^}]*overflow:\s*hidden/);
  });

  it('gives both signed-in layouts the shared content scroller', () => {
    const classic = source('src/components/layouts/auth.tsx');
    expect(classic).toContain('<ContentScroller as="div">{children}</ContentScroller>');
    expect(classic).toMatch(/<SidebarInset className="[^"]*h-svh[^"]*overflow-hidden/);
    expect(source('src/features/shell/components/workspace-shell/workspace-shell.tsx')).toContain(
      '<ContentScroller',
    );
  });

  it('lets public pages scroll on short screens', () => {
    expect(source('src/pages/(public)/layout.tsx')).toContain('overflow-y-auto');
  });
});
