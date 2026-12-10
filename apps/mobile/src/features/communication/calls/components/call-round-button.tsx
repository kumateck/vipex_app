import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, CountBadge } from '@mobile/components/ui/v2';
import { CALL_COLORS } from './call-colors';

type Props = {
  icon: string;
  label: string;
  onPress: () => void;
  /** Filled background: hang up and answer use their own colours. */
  color?: string;
  /** A toggle that is on (muted, camera off): white with a dark icon. */
  active?: boolean;
  size?: number;
  /** Turns the phone icon on its side, the usual hang-up sign. */
  hangUp?: boolean;
  /** A count on the button's corner (new chat messages, people waiting). */
  badge?: number;
};

/** A round call button with its label underneath. */
export const CallRoundButton = memo(function CallRoundButton({
  icon,
  label,
  onPress,
  color,
  active = false,
  size = 64,
  hangUp = false,
  badge = 0,
}: Props) {
  const background = color ?? (active ? CALL_COLORS.controlOn : CALL_COLORS.control);
  const iconColor = active && !color ? CALL_COLORS.stage : CALL_COLORS.text;
  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={badge > 0 ? `${label}, ${badge} new` : label}
        accessibilityState={{ selected: active }}
        hitSlop={8}
        style={({ pressed }) => [
          styles.button,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
          pressed ? styles.pressed : null,
        ]}
      >
        <Ionicons
          name={icon}
          size={size * 0.42}
          color={iconColor}
          style={hangUp ? styles.hangUp : undefined}
        />
        {badge > 0 ? (
          <View style={styles.badge}>
            <CountBadge count={badge} />
          </View>
        ) : null}
      </Pressable>
      <AppText variant="caption1" numberOfLines={1} style={styles.label}>
        {label}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6, minWidth: 72 },
  button: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  hangUp: { transform: [{ rotate: '135deg' }] },
  badge: { position: 'absolute', top: -2, right: -6 },
  label: { color: CALL_COLORS.textMuted },
});
