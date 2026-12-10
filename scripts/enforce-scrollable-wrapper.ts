import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Page scrolling contract (docs/NAVIGATION_SHELL.md#page-scrolling): the window never scrolls and
 * each signed-in layout gives pages one scroller, `ContentScroller`. A page that adds its own
 * full-page scroller nests a second scroll bar inside it, and a height measured from the window
 * goes stale once the page scrolls. This check fails on:
 * - any use of the removed `ScrollableWrapper` or `@/components/ui/scroll-wrapper`;
 * - a page or feature root sized to the window with its own vertical scroll
 *   (`h-[calc(100vh…)]` or `h-screen` together with `overflow-y-auto`/`overflow-auto`), outside the
 *   panes listed below that need their own scroller. A `sticky` side pane (a list beside the
 *   content that stays in view) may scroll on its own.
 */
const ROOTS = [path.join('src', 'pages'), path.join('src', 'features'), path.join('src', 'shared')];
const LEGACY = /ScrollableWrapper|components\/ui\/scroll-wrapper/;
/** A fixed window height (`h-screen`, `h-[calc(100vh…)]`); a `max-h-` bounded list is fine. */
const WINDOW_HEIGHT = /(?<![\w-])h-(?:screen|\[calc\(100(?:vh|svh|dvh)[^\]]*\])/;
const OWN_SCROLL = /\boverflow(?:-y)?-auto\b/;
/** Panes with their own scroll area on purpose (chat threads, call rooms, public self-service). */
const EXEMPT = [
  '/communication/',
  '/self-service/components/self-service-booking',
  '/ai-chat/',
  '/shell/components/content-scroller',
  // Comment only: explains why PageShell does not use the removed wrapper.
  '/shared/layout/components/page-shell.tsx',
];

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const next = path.join(dir, entry.name);
      if (entry.isDirectory()) return walk(next);
      return entry.isFile() && /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
        ? [next]
        : [];
    }),
  );
  return files.flat();
}

const toPosix = (value: string) => value.split(path.sep).join('/');

async function main() {
  const files = (await Promise.all(ROOTS.map((root) => walk(root)))).flat();
  const violations: string[] = [];

  for (const file of files) {
    const posix = toPosix(file);
    if (EXEMPT.some((part) => posix.includes(part))) continue;
    const code = await readFile(file, 'utf8');
    if (LEGACY.test(code)) {
      violations.push(`${posix}: uses the removed ScrollableWrapper`);
      continue;
    }
    code.split('\n').forEach((line, index) => {
      if (WINDOW_HEIGHT.test(line) && OWN_SCROLL.test(line) && !/\bsticky\b/.test(line)) {
        violations.push(
          `${posix}:${index + 1}: window-height scroller inside the content scroller`,
        );
      }
    });
  }

  if (violations.length > 0) {
    console.error('Page scrolling check failed:\n');
    for (const violation of violations) console.error(`- ${violation}`);
    console.error(
      '\nThe layout scrolls pages (ContentScroller). Remove the page-level scroller; give a pane ' +
        'its own scroll with min-h-0 and overflow-y-auto inside a sized parent instead.',
    );
    process.exit(1);
  }

  console.log('Page scrolling check passed. Pages rely on the layout scroller.');
}

await main();
