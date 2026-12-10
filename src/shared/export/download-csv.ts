import { buildCsv, type CsvDocument } from './csv-document';
import { downloadTextFile } from './download-file';

/** Builds the CSV (see buildCsv) and saves it. */
export function downloadCsvDocument(filename: string, document: CsvDocument) {
  downloadTextFile(filename, buildCsv(document), 'text/csv;charset=utf-8');
}
