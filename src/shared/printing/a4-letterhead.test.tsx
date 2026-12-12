import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { PrintLetterhead } from '@/features/shell/components/print-letterhead';
import {
  A4_FLOW_STYLE,
  A4_LETTERHEAD_ATTRIBUTE,
  a4LetterheadHtml,
  insertA4Letterhead,
  withA4Letterhead,
} from './a4-letterhead';

const count = (html: string, text: string) => html.split(text).length - 1;

describe('A4 letterhead', () => {
  it('shows the logo, company name and contact line', () => {
    const html = a4LetterheadHtml();
    expect(html).toContain('VIPEX COMPANY LTD');
    expect(html).toContain('Complaints: +233 27 501 9133');
    expect(html).toContain('www.vipexparcels.com');
    expect(html).toContain('<img src="data:image/');
  });

  it('goes right after <body> of a full document, with the multi-page style in <head>', () => {
    const html = withA4Letterhead(
      '<html><head><title>x</title></head><body class="a"><h1>Rider list</h1></body></html>',
    );
    expect(html.indexOf(A4_LETTERHEAD_ATTRIBUTE)).toBeGreaterThan(html.indexOf('<body class="a">'));
    expect(html.indexOf(A4_LETTERHEAD_ATTRIBUTE)).toBeLessThan(html.indexOf('<h1>'));
    expect(html).toContain(`<style>${A4_FLOW_STYLE}</style></head>`);
  });

  it('goes in front of a fragment and is never added twice', () => {
    const once = withA4Letterhead('<table></table>');
    expect(once.endsWith('<table></table>')).toBe(true);
    expect(count(withA4Letterhead(once), `${A4_LETTERHEAD_ATTRIBUTE}=`)).toBe(1);
  });

  it('lifts the one-screen height lock so long lists print on every page', () => {
    expect(A4_FLOW_STYLE).toContain('height: auto !important');
    expect(A4_FLOW_STYLE).toContain('overflow: visible !important');
  });

  it('adds the letterhead and style to a print frame once', () => {
    const inserted: string[] = [];
    const styles: string[] = [];
    let present = false;
    const frame = {
      querySelector: () => (present ? {} : null),
      createElement: () => ({ textContent: '' }),
      head: { appendChild: (node: { textContent: string }) => styles.push(node.textContent) },
      body: {
        insertAdjacentHTML: (position: string, html: string) => {
          inserted.push(`${position}:${html.slice(0, 40)}`);
          present = true;
        },
      },
    } as unknown as Document;
    insertA4Letterhead(frame);
    insertA4Letterhead(frame);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]?.startsWith(`afterbegin:<div ${A4_LETTERHEAD_ATTRIBUTE}`)).toBe(true);
    expect(styles).toEqual([A4_FLOW_STYLE]);
  });

  it('shows on printed pages only', () => {
    const html = renderToStaticMarkup(<PrintLetterhead />);
    expect(html.startsWith('<div class="hidden print:block">')).toBe(true);
    expect(html).toContain('VIPEX COMPANY LTD');
  });
});
