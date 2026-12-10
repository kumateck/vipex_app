import { memo, type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius } from '@mobile/theme/layout';
import { AppText } from './app-text';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

const HEIGHT: Record<ButtonSize, number> = { sm: 36, md: 44, lg: 52 };

function useVariantColors(variant: ButtonVariant) {
  const { colors: c } = useAppearance().theme;
  return {
    primary: { bg: c.primary, fg: c.primaryText, border: 'transparent' },
    secondary: { bg: c.cardMuted, fg: c.text, border: c.border },
    ghost: { bg: 'transparent', fg: c.text, border: 'transparent' },
    destructive: { bg: c.danger, fg: '#FFFFFF', border: 'transparent' },
  }[variant];
}

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export const Button = memo(function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityHint,
  style,
}: ButtonProps) {
  const colors = useVariantColors(variant);
  const { theme } = useAppearance();
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: HEIGHT[size],
          paddingHorizontal: size === 'sm' ? 12 : 18,
          backgroundColor: colors.bg,
          borderColor: colors.border,
          opacity: inactive ? 0.5 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        pressed &&
          !inactive && {
            backgroundColor: variant === 'ghost' ? theme.colors.pressed : colors.bg,
            opacity: 0.85,
          },
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? <ActivityIndicator size="small" color={colors.fg} /> : null}
        {!loading && icon ? (
          <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={colors.fg} />
        ) : null}
        <AppText
          variant={size === 'sm' ? 'footnote' : 'callout'}
          weight="600"
          style={{ color: colors.fg }}
        >
          {title}
        </AppText>
      </View>
    </Pressable>
  );
});

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  badge?: boolean;
};

/** A round icon-only button; always at least 44 pt to touch, labelled for screen readers. */
export const IconButton = memo(function IconButton({
  icon,
  label,
  onPress,
  variant = 'ghost',
  size = 'md',
  disabled = false,
  badge = false,
}: IconButtonProps) {
  const colors = useVariantColors(variant);
  const { theme } = useAppearance();
  const box = size === 'sm' ? 36 : size === 'lg' ? 56 : 44;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={box < 44 ? (44 - box) / 2 : 0}
      style={({ pressed }) => [
        styles.icon,
        {
          width: box,
          height: box,
          backgroundColor: pressed && variant === 'ghost' ? theme.colors.pressed : colors.bg,
          borderColor: colors.border,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <Ionicons name={icon} size={size === 'lg' ? 24 : 20} color={colors.fg} />
      {badge ? (
        <View
          style={[
            styles.dot,
            { backgroundColor: theme.colors.primary, borderColor: theme.colors.card },
          ]}
        />
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    borderRadius: mobileRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: {
    borderRadius: mobileRadius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
});
