import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Surface } from '@mobile/components/ui/v2';
import { useNetworkDiagnostics } from '../../hooks/use-network-diagnostics';

type Probe = { key: string; label: string; ok: boolean; detail: string };

/** Network check for support: can this phone reach the API, LiveKit and file storage. */
export const MeDiagnostics = memo(function MeDiagnostics() {
  const diagnostics = useNetworkDiagnostics();
  const result = diagnostics.result;
  const groups: { title: string; probes: Probe[] }[] = result
    ? [
        {
          title: 'API',
          probes: result.api.probes.map((probe) => ({
            key: probe.apiBaseUrl,
            label: probe.apiBaseUrl,
            ok: probe.ok,
            detail: `${probe.status ?? '-'} / ${probe.latencyMs} ms`,
          })),
        },
        {
          title: 'LiveKit',
          probes: result.livekit.probes.map((probe) => ({
            key: probe.url,
            label: probe.url,
            ok: probe.ok,
            detail: `${probe.status ?? '-'} / ${probe.latencyMs} ms`,
          })),
        },
        {
          title: 'File storage',
          probes: result.minio.probes.map((probe) => ({
            key: probe.url,
            label: probe.url,
            ok: probe.ok,
            detail: `${probe.status ?? '-'} / ${probe.latencyMs} ms`,
          })),
        },
      ].filter((group) => group.probes.length > 0)
    : [];
  return (
    <Surface style={styles.card}>
      <AppText variant="headline">Network check</AppText>
      <AppText variant="footnote" tone="subtle">
        Checks that this phone can reach the VIPEX servers. Support may ask you to run it.
      </AppText>
      <Button
        title="Run network check"
        variant="secondary"
        loading={diagnostics.loading}
        onPress={() => void diagnostics.run()}
      />
      {diagnostics.error ? (
        <AppText variant="footnote" tone="danger">
          {diagnostics.error}
        </AppText>
      ) : null}
      {groups.map((group) => (
        <View key={group.title} style={styles.group}>
          <AppText variant="footnote" weight="700" tone="muted">
            {group.title}
          </AppText>
          {group.probes.map((probe) => (
            <AppText key={probe.key} variant="caption1" tone={probe.ok ? 'success' : 'danger'}>
              {probe.ok ? 'OK' : 'Failed'} · {probe.label} ({probe.detail})
            </AppText>
          ))}
        </View>
      ))}
    </Surface>
  );
});

const styles = StyleSheet.create({
  card: { gap: 10 },
  group: { gap: 2 },
});
