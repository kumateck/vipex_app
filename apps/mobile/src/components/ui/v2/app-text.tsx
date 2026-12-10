import { memo } from 'react';
import { Text, type TextProps } from 'react-native';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileTextStyles } from '@mobile/theme/layout';

export type TextVariant = keyof typeof mobileTextStyles;
export type TextTone =
  | 'default'
  | 'muted'
  | 'subtle'
  | 'primary'
  | 'danger'
  | 'success'
  | 'warning'
  | 'info'
  | 'onPrimary';

type AppTextProps = TextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  weight?: '400' | '500' | '600' | '700';
};

/** Text in the mobile type scale; scales with the system font size (capped at 1.6×). */
export const AppText = memo(function AppText({
  variant = 'body',
  tone = 'default',
  weight,
  style,
  maxFontSizeMultiplier = 1.6,
  ...props
}: AppTextProps) {
  const { theme } = useAppearance();
  const c = theme.colors;
  const color = {
    default: c.text,
    muted: c.textMuted,
    subtle: c.textSubtle,
    primary: c.primary,
    danger: c.danger,
    success: c.success,
    warning: c.warning,
    info: c.info,
    onPrimary: c.primaryText,
  }[tone];
  return (
    <Text
      {...props}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[mobileTextStyles[variant], { color }, weight ? { fontWeight: weight } : null, style]}
    />
  );
});
