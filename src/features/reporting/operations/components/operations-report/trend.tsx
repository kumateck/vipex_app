import { useMemo } from 'react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Bar, BarChart, XAxis, YAxis, CartesianGrid } from 'recharts';
import type { OperationsResult } from '@/shared/reporting';

const config = {
  dispatched: { label: 'Dispatched', color: 'var(--chart-3)' },
  inTransit: { label: 'Still in transit', color: 'var(--chart-2)' },
  gross: { label: 'Gross sales (GHS)', color: 'var(--chart-1)' },
  confirmed: { label: 'Confirmed by Accounts (GHS)', color: 'var(--chart-2)' },
  received: { label: 'Received', color: 'var(--chart-1)' },
  waiting: { label: 'Awaiting pickup now', color: 'var(--chart-2)' },
};

export function Trend({ data, waitingOnly }: { data: OperationsResult; waitingOnly: boolean }) {
  const rows = useMemo(
    () =>
      data.kind !== 'shift-sales'
        ? data.periods
        : data.periods.map((row) => ({
            period: row.period,
            gross: row.gross / 100,
            confirmed: row.confirmed === null ? null : row.confirmed / 100,
          })),
    [data],
  );
  const keys: (keyof typeof config)[] =
    data.kind === 'branch-stock'
      ? waitingOnly
        ? ['waiting']
        : ['received', 'waiting']
      : data.kind !== 'shift-sales'
        ? waitingOnly
          ? ['inTransit']
          : ['dispatched', 'received', 'inTransit']
        : data.accountsEnabled
          ? ['gross', 'confirmed']
          : ['gross'];
  return (
    <section
      className="border-surface-border bg-card space-y-3 rounded-lg border p-card"
      aria-label="Period comparison"
    >
      <div className="flex flex-wrap gap-4 text-xs font-medium">
        {keys.map((key) => (
          <span className="flex items-center gap-2" key={key}>
            <span className="size-2.5 rounded-sm" style={{ background: config[key].color }} />
            {config[key].label}
          </span>
        ))}
      </div>
      <ChartContainer config={config} className="h-56 w-full">
        <BarChart accessibilityLayer data={rows} margin={{ right: 12 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="period"
            minTickGap={28}
            tickFormatter={(period: string) => (period.length === 10 ? period.slice(5) : period)}
          />
          <YAxis allowDecimals={data.kind === 'shift-sales'} width={75} />
          <ChartTooltip content={<ChartTooltipContent />} />
          {keys.map((key) => (
            <Bar
              key={key}
              dataKey={key}
              fill={'var(--color-' + key + ')'}
              maxBarSize={52}
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </section>
  );
}
