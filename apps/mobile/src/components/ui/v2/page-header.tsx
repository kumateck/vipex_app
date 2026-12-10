import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { mobileSpacing } from '@mobile/theme/layout';
import { AppText } from './app-text';

/** The title block at the top of a page's content, with optional actions on the right. */
export const PageHeader = memo(function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string | null;
  actions?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.body}>
        <AppText variant="title1" weight="700" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="subhead" tone="subtle">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actions}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: mobileSpacing.sm },
  body: { flex: 1, gap: 2 },
});
