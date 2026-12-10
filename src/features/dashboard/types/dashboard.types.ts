/** One key figure: shown in the summary strip and exported as a CSV row. */
export interface DashboardMetric {
  label: string;
  value: string | number;
}

/** One label/value line in a dashboard detail card. */
export interface DashboardDetailRow {
  label: string;
  value: string | number;
}
