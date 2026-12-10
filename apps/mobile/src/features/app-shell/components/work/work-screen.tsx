import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, EmptyState, ListRow, ScreenHeader, Surface } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useWorkSections } from '../../hooks/use-work-sections';

/** The Work tab: every work screen this role may open, in groups (what the side menu held). */
export function WorkScreen() {
  const { theme } = useAppearance();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const sections = useWorkSections();
  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      <ScreenHeader title="Work" large />
      {sections.length ? (
        <ScrollView contentContainerStyle={styles.body}>
          {sections.map((section) => (
            <View key={section.title} style={styles.section}>
              <AppText
                variant="eyebrow"
                tone="subtle"
                accessibilityRole="header"
                style={styles.title}
              >
                {section.title.toUpperCase()}
              </AppText>
              <Surface padded={false} style={styles.card}>
                {section.items.map((item) => (
                  <ListRow
                    key={item.key}
                    title={item.label}
                    chevron
                    leading={
                      <View style={[styles.icon, { backgroundColor: theme.colors.cardMuted }]}>
                        <Ionicons name={item.icon} size={20} color={theme.colors.primary} />
                      </View>
                    }
                    onPress={() => navigation.navigate(item.screen, item.params)}
                  />
                ))}
              </Surface>
            </View>
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          icon="briefcase-outline"
          title="No work screens"
          message="Your role has no work screens on the phone. Ask an administrator if this looks wrong."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: 16, gap: 20 },
  section: { gap: 8 },
  title: { paddingHorizontal: 4 },
  card: { overflow: 'hidden' },
  icon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
