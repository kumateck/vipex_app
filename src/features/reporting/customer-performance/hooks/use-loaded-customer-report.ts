import { useRef, useState } from 'react';
import { isCustomerReportAccessDenied } from '../utils';

export function useLoadedCustomerReport<Report>(scope: string) {
  const [snapshot, setSnapshot] = useState<{ scope: string; report: Report }>();
  const latestRequest = useRef(0);

  async function apply(request: { unwrap: () => Promise<Report> }) {
    const version = ++latestRequest.current;
    try {
      const report = await request.unwrap();
      if (version === latestRequest.current) setSnapshot({ scope, report });
    } catch (error) {
      if (version === latestRequest.current && isCustomerReportAccessDenied(error)) {
        setSnapshot(undefined);
      }
    }
  }

  return { report: snapshot?.scope === scope ? snapshot.report : undefined, apply };
}
