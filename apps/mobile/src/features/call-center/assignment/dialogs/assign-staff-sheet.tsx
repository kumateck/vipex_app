import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, BottomSheet, Button, ListRow, SearchField } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileSpacing } from '@mobile/theme/layout';
import type { useCallCenterAssign } from '../hooks';

type Props = ReturnType<typeof useCallCenterAssign>['sheet'];

export function AssignStaffSheet(props: Props) {
  const { theme } = useAppearance();
  const [search, setSearch] = useState('');
  const count = props.targets.length;
  const term = search.trim().toLowerCase();
  const staff = term
    ? props.staff.filter((member) => member.fullname.toLowerCase().includes(term))
    : props.staff;
  const emptyText = props.loading
    ? 'Loading staff…'
    : term
      ? 'No matching staff'
      : 'No active staff at your branch and location';

  return (
    <BottomSheet
      visible={count > 0}
      onClose={props.onClose}
      title={count === 1 ? `Assign ${props.targets[0]!.bookingCode}` : `Assign ${count} parcels`}
    >
      <View style={styles.search}>
        <SearchField value={search} onChangeText={setSearch} placeholder="Search staff" />
      </View>
      {props.error ? (
        <View style={styles.message}>
          <AppText accessibilityRole="alert" variant="subhead" tone="danger">
            {props.error}
          </AppText>
          <Button title="Try again" variant="secondary" onPress={props.onRetry} />
        </View>
      ) : (
        <FlatList
          data={staff}
          keyExtractor={(member) => member.id}
          keyboardShouldPersistTaps="handled"
          style={styles.list}
          renderItem={({ item }) => (
            <ListRow
              title={item.fullname}
              subtitle={item.roleName}
              selected={item.id === props.staffId}
              trailing={
                item.id === props.staffId ? (
                  <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                ) : undefined
              }
              onPress={props.saving ? undefined : () => props.setStaffId(item.id)}
            />
          )}
          ListEmptyComponent={
            <AppText variant="subhead" tone="subtle" style={styles.empty}>
              {emptyText}
            </AppText>
          }
        />
      )}
      <View style={styles.actions}>
        <Button
          title="Assign"
          onPress={props.onSave}
          loading={props.saving}
          disabled={!props.staffId || props.loading || Boolean(props.error)}
        />
        <Button title="Cancel" variant="ghost" onPress={props.onClose} disabled={props.saving} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: mobileSpacing.lg, paddingBottom: mobileSpacing.sm },
  list: { maxHeight: 360 },
  message: { padding: mobileSpacing.lg, gap: mobileSpacing.sm },
  empty: { textAlign: 'center', padding: mobileSpacing.lg },
  actions: {
    paddingHorizontal: mobileSpacing.lg,
    paddingTop: mobileSpacing.sm,
    gap: mobileSpacing.sm,
  },
});
