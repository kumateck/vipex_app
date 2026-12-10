import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeTabScreen from '../../../../../app/(app)/(tabs)/index';
import ChatTabScreen from '../../../../../app/(app)/(tabs)/chat';
import SuperSearchScreen from '../../../../../app/(app)/super-search';
import { useChatUnreadTotal } from '../../hooks/use-chat-unread-total';
import { useWorkSections } from '../../hooks/use-work-sections';
import { MeScreen } from '../me/me-screen';
import { WorkScreen } from '../work/work-screen';
import { TabIcon } from './tab-icon';
import { useTabScreenOptions } from './use-tab-screen-options';

const Tabs = createBottomTabNavigator();

/**
 * Bottom tabs (Dodo layout on VIPEX v2): Home, Chats with an unread badge, Search,
 * Work (only for users with work screens) and Me. Work and Me replace the old side drawer.
 */
export function AppTabs() {
  const screenOptions = useTabScreenOptions();
  const unread = useChatUnreadTotal(true);
  const hasWork = useWorkSections().length > 0;
  return (
    <Tabs.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
      <Tabs.Screen
        name="HomeTab"
        component={HomeTabScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="home-outline" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="ChatTab"
        component={ChatTabScreen}
        options={{
          title: 'Chats',
          tabBarAccessibilityLabel: unread ? `Chats, ${unread} unread` : 'Chats',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="chatbubbles-outline" color={color} focused={focused} badge={unread} />
          ),
        }}
      />
      <Tabs.Screen
        name="SearchTab"
        component={SuperSearchScreen}
        options={{
          title: 'Search',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="search-outline" color={color} focused={focused} />
          ),
        }}
      />
      {hasWork ? (
        <Tabs.Screen
          name="WorkTab"
          component={WorkScreen}
          options={{
            title: 'Work',
            tabBarIcon: ({ color, focused }) => (
              <TabIcon name="briefcase-outline" color={color} focused={focused} />
            ),
          }}
        />
      ) : null}
      <Tabs.Screen
        name="ProfileTab"
        component={MeScreen}
        options={{
          title: 'Me',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="person-circle-outline" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs.Navigator>
  );
}
