import { useCallback, useState } from 'react';
import {
  runNetworkDiagnostics,
  type NetworkDiagnosticsResult,
} from '@mobile/lib/network-diagnostics';
import { useAuth } from '@mobile/providers/auth-provider';

/** Runs the API, LiveKit and file storage reachability checks from Me. */
export function useNetworkDiagnostics() {
  const { session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NetworkDiagnosticsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(
        await runNetworkDiagnostics({
          communicationToken: session.accessToken,
          livekitAccessToken: session.accessToken,
        }),
      );
    } catch (cause) {
      setResult(null);
      setError(cause instanceof Error ? cause.message : 'Diagnostics failed');
    } finally {
      setLoading(false);
    }
  }, [session.accessToken]);
  return { loading, result, error, run };
}
