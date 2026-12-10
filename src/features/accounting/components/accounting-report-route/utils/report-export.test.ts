import { describe, expect, test } from 'bun:test';
import { accountingPrintHtml, escapeHtml } from './report-export';

describe('accounting report print', () => {
  test('escapes HTML in titles, headings and cells', () => {
    expect(escapeHtml(`<b>"Tom" & 'Jerry'</b>`)).toBe(
      '&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;',
    );
    const html = accountingPrintHtml('Ledger <script>', [
      { heading: 'Lines', headers: ['Account', 'Amount'], rows: [['<img src=x>', 'GHS 10.00']] },
    ]);
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x&gt;');
  });

  test('right-aligns amount columns and names the generating user and period', () => {
    const html = accountingPrintHtml(
      'Trial balance',
      [{ heading: 'Accounts', headers: ['Account', 'Debit'], rows: [['Cash', 'GHS 1,000.00']] }],
      { generatedBy: 'Ama Mensah', dateFrom: '2026-12-01', dateTo: '2026-12-10' },
    );
    expect(html).toContain('class="num"');
    expect(html).toContain('by Ama Mensah');
    expect(html).toContain('2026-12-01');
  });
});
