import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, TextField } from '@mobile/components/ui/v2';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

type QueueSearchPanelProps = {
  search: string;
  loading: boolean;
  loadingBoards: boolean;
  canSearch: boolean;
  onChangeSearch: (value: string) => void;
  onSearch: () => void;
  onRefresh: () => void;
};

export function QueueSearchPanel(props: QueueSearchPanelProps) {
  const { theme } = useAppearance();
  return (
    <Card>
      <View style={styles.titleRow}>
        <View style={[styles.icon, { backgroundColor: `${theme.colors.primary}18` }]}>
          <Ionicons name="search-outline" size={18} color={theme.colors.primary} />
        </View>
        <View style={styles.heading}>
          <AppText variant="headline" style={styles.title}>
            Find a parcel
          </AppText>
          <AppText variant="caption1" tone="subtle" style={styles.subtitle}>
            Search by queue code, booking code, customer, or phone
          </AppText>
        </View>
      </View>
      <TextField
        value={props.search}
        onChangeText={props.onChangeSearch}
        onSubmitEditing={props.onSearch}
        returnKeyType="search"
        autoCapitalize="none"
        placeholder="Queue code, booking, name, or phone"
      />
      <View style={styles.actions}>
        <View style={styles.primaryAction}>
          <Button
            title={props.loading ? 'Searching…' : 'Search'}
            onPress={props.onSearch}
            disabled={!props.canSearch || props.loading || !props.search.trim()}
          />
        </View>
        <Button
          title={props.loadingBoards ? 'Refreshing…' : 'Refresh'}
          onPress={props.onRefresh}
          disabled={props.loadingBoards}
          variant="secondary"
        />
      </View>
      {!props.canSearch ? (
        <AppText variant="caption1" tone="subtle" style={styles.permission}>
          Parcel search is unavailable for your current permissions.
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: mobileSpacing.sm },
  icon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, gap: 1 },
  title: { ...mobileTextStyles.headline },
  subtitle: { ...mobileTextStyles.caption1 },
  actions: { flexDirection: 'row', alignItems: 'stretch', gap: mobileSpacing.sm },
  primaryAction: { flex: 1 },
  permission: { ...mobileTextStyles.caption1 },
});
