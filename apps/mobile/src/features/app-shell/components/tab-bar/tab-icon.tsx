import { memo, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { CountBadge } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius } from '@mobile/theme/layout';

type TabIconProps = {
  name: ComponentProps<typeof Ionicons>['name'];
  focused: boolean;
  color: string;
  badge?: number;
};

/** Dodo tab icon: filled accent pill when selected, with an optional unread badge. */
export const TabIcon = memo(function TabIcon({ name, focused, color, badge = 0 }: TabIconProps) {
  const { theme } = useAppearance();
  const icon = (focused ? name.replace(/-outline$/, '') : name) as TabIconProps['name'];
  return (
    <View
      style={[styles.pill, { backgroundColor: focused ? theme.colors.selected : 'transparent' }]}
    >
      <Ionicons name={icon} size={21} color={focused ? theme.colors.primary : color} />
      {badge > 0 ? (
        <View style={styles.badge}>
          <CountBadge count={badge} />
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  pill: {
    width: 52,
    height: 30,
    borderRadius: mobileRadius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { position: 'absolute', top: -6, right: 0 },
});
