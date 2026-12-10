import { memo, type PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileShadow, mobileSpacing } from '@mobile/theme/layout';

type SurfaceProps = PropsWithChildren<{
  tone?: 'card' | 'muted';
  padded?: boolean;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
}>;

/** A card surface: hairline border in dark mode, soft shadow in light mode. */
export const Surface = memo(function Surface({
  tone = 'card',
  padded = true,
  elevated = false,
  style,
  children,
}: SurfaceProps) {
  const { theme } = useAppearance();
  const dark = theme.scheme === 'dark';
  return (
    <View
      style={[
        styles.base,
        elevated && !dark ? mobileShadow.card : null,
        {
          backgroundColor: tone === 'muted' ? theme.colors.cardMuted : theme.colors.card,
          borderColor: theme.colors.border,
          borderWidth: dark || !elevated ? StyleSheet.hairlineWidth : 0,
          padding: padded ? mobileSpacing.lg : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  base: { borderRadius: mobileRadius.lg },
});

/** A padded, raised Surface whose children sit 8 pt apart: the everyday content card. */
export const Card = memo(function Card({
  style,
  children,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return (
    <Surface elevated style={[cardStyles.card, style]}>
      {children}
    </Surface>
  );
});

const cardStyles = StyleSheet.create({ card: { gap: mobileSpacing.sm } });
