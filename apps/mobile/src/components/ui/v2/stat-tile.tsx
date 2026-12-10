import { memo } from 'react';
import { StyleSheet } from 'react-native';
import { AppText, type TextTone } from './app-text';
import { Surface } from './surface';

type StatTileProps = {
  label: string;
  value: string | number;
  hint?: string | null;
  tone?: TextTone;
};

/** A figure with its label, for dashboards and summaries. Put two in a row. */
export const StatTile = memo(function StatTile({
  label,
  value,
  hint,
  tone = 'default',
}: StatTileProps) {
  return (
    <Surface style={styles.tile}>
      <AppText variant="caption1" tone="muted" numberOfLines={1}>
        {label}
      </AppText>
      <AppText variant="title2" weight="700" tone={tone} numberOfLines={1} adjustsFontSizeToFit>
        {String(value)}
      </AppText>
      {hint ? (
        <AppText variant="caption2" tone="subtle" numberOfLines={2}>
          {hint}
        </AppText>
      ) : null}
    </Surface>
  );
});

const styles = StyleSheet.create({ tile: { flex: 1, minWidth: 140, gap: 4 } });
