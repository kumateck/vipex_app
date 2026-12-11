import { a4LetterheadHtml } from '@/shared/printing/a4-letterhead';

// Built once from fixed text and the embedded logo (no user input).
const LETTERHEAD = { __html: a4LetterheadHtml() };

/**
 * The ViPex letterhead above the page when a page itself is printed (browser Print on reports,
 * dashboards and lists). Hidden on screen. Documents printed through the print service get the
 * same letterhead from `withA4Letterhead` / `insertA4Letterhead` instead.
 */
export function PrintLetterhead() {
  return <div className="hidden print:block" dangerouslySetInnerHTML={LETTERHEAD} />;
}
