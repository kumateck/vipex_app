import { forwardRef } from 'react';
import { formatDateTime as sharedFormatDateTime } from '@/lib/dates';
import { PRINT_LOGO_DATA_URI } from '@/shared/printing/print-logo';
import { numericColumns, printOrientation, printableReportCss } from './printable-report-layout';

export interface PrintableReportSection {
  heading: string;
  headers: string[];
  rows: string[][];
}

export interface PrintableReportDocumentProps {
  companyName: string;
  title: string;
  paperSize?: 'Letter' | 'A4';
  subtitle?: string | null;
  generatedAt: string;
  /** Name of the person who ran the report, printed under the generated time. */
  generatedBy?: string | null;
  filters?: Array<{ label: string; value: string }>;
  /** Headline figures, printed as a small table above the sections. */
  summary?: Array<{ label: string; value: string }>;
  sections: PrintableReportSection[];
}

const CELL = { border: '1px solid #d1d5db', padding: '6px' } as const;

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return sharedFormatDateTime(value);
}

export const PrintableReportDocument = forwardRef<HTMLDivElement, PrintableReportDocumentProps>(
  function PrintableReportDocument(
    {
      companyName,
      title,
      paperSize = 'Letter',
      subtitle,
      generatedAt,
      generatedBy,
      filters = [],
      summary = [],
      sections,
    },
    ref,
  ) {
    const orientation = printOrientation(sections);
    return (
      <div ref={ref} className="bg-white text-black">
        <style>{printableReportCss({ paperSize, orientation, title })}</style>
        <div style={{ fontFamily: 'Arial, sans-serif', padding: '10mm', color: '#111827' }}>
          <header
            style={{
              borderBottom: '2px solid #111827',
              paddingBottom: '12px',
              marginBottom: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src={PRINT_LOGO_DATA_URI}
                  alt="Vipex logo"
                  style={{ width: '42px', height: '42px', objectFit: 'contain' }}
                />
                <div style={{ fontSize: '24px', fontWeight: 700 }}>{companyName}</div>
              </div>
            </div>
            <div style={{ fontSize: '18px', marginTop: '8px', fontWeight: 600 }}>{title}</div>
            {subtitle ? <div style={{ marginTop: '4px', color: '#4b5563' }}>{subtitle}</div> : null}
            <div style={{ marginTop: '6px', fontSize: '12px', color: '#4b5563' }}>
              Generated: {formatDateTime(generatedAt)}
              {generatedBy ? ` by ${generatedBy}` : null}
            </div>
          </header>

          {filters.length ? (
            <section style={{ marginBottom: '18px' }}>
              <div style={{ fontWeight: 700, marginBottom: '8px' }}>Filters</div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '8px 16px',
                  fontSize: '12px',
                }}
              >
                {filters.map((filter) => (
                  <div key={`${filter.label}-${filter.value}`}>
                    <strong>{filter.label}:</strong> {filter.value}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {summary.length ? (
            <section style={{ marginBottom: '18px' }}>
              <div style={{ fontWeight: 700, marginBottom: '8px' }}>Summary</div>
              <table style={{ borderCollapse: 'collapse', fontSize: '12px', minWidth: '50%' }}>
                <tbody>
                  {summary.map((item) => (
                    <tr key={item.label}>
                      <th style={{ ...CELL, background: '#f3f4f6', textAlign: 'left' }}>
                        {item.label}
                      </th>
                      <td style={{ ...CELL, textAlign: 'right' }}>{item.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {sections.map((section) => {
            const numeric = numericColumns(section);
            return (
              <section key={section.heading} style={{ marginBottom: '20px' }}>
                <div style={{ fontWeight: 700, marginBottom: '8px' }}>{section.heading}</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr>
                      {section.headers.map((header, column) => (
                        <th
                          key={header}
                          style={{
                            ...CELL,
                            background: '#f3f4f6',
                            textAlign: numeric[column] ? 'right' : 'left',
                          }}
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.rows.length ? (
                      section.rows.map((row, rowIndex) => (
                        <tr key={`${section.heading}-${rowIndex}`}>
                          {row.map((cell, cellIndex) => (
                            <td
                              key={`${section.heading}-${rowIndex}-${cellIndex}`}
                              style={{
                                ...CELL,
                                textAlign: numeric[cellIndex] ? 'right' : 'left',
                                fontVariantNumeric: numeric[cellIndex] ? 'tabular-nums' : undefined,
                              }}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={section.headers.length} style={CELL}>
                          No rows available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </section>
            );
          })}
        </div>
      </div>
    );
  },
);
