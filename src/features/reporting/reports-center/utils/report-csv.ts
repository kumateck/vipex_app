import type { PrintableReportSection } from '../../components/printable-report-document';

export function escapeCsv(value: string | number) {
  const stringValue = String(value);
  if (
    stringValue.includes(',') ||
    stringValue.includes('"') ||
    stringValue.includes('\n') ||
    stringValue.includes('\r')
  ) {
    return `"${stringValue.replaceAll('"', '""')}"`;
  }
  return stringValue;
}

export function toCsv(section: PrintableReportSection) {
  return [section.headers, ...section.rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
}

export function downloadCsv(filename: string, section: PrintableReportSection) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([toCsv(section)], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}
