import { ZodError } from 'zod';
import { compareDiagnostics } from './diagnostics-delta';

const [start, end, ...extra] = Bun.argv.slice(2);
if (!start || !end || extra.length) {
  console.error('Usage: bun scripts/performance/compare-diagnostics.ts start.json end.json');
  process.exit(2);
}

const [startCapture, endCapture] = await Promise.all([
  Bun.file(start).json(),
  Bun.file(end).json(),
]).catch(() => {
  console.error('Could not read both diagnostic JSON files.');
  process.exit(1);
});

try {
  console.log(JSON.stringify(compareDiagnostics(startCapture, endCapture), null, 2));
} catch (error) {
  const message =
    error instanceof ZodError
      ? 'Capture format is invalid. Collect both snapshots with the current diagnostics script.'
      : error instanceof Error
        ? error.message
        : 'Could not compare captures.';
  console.error(message);
  process.exitCode = 1;
}
