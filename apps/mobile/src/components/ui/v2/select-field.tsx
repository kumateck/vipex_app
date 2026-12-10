import { memo, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing } from '@mobile/theme/layout';
import { AppText } from './app-text';
import { BottomSheet } from './bottom-sheet';
import { ListRow } from './list-row';
import { SearchField } from './text-field';

export type SelectOption = { value: string; label: string; description?: string | null };

type SelectFieldProps = {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  /** Show a search box in the sheet (on by default above 8 options). */
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string | null;
};

/** A field that opens a bottom sheet of options. */
export const SelectField = memo(function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  searchable,
  searchPlaceholder = 'Search',
  disabled = false,
  loading = false,
  error,
}: SelectFieldProps) {
  const { theme } = useAppearance();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((option) => option.value === value);
  const showSearch = searchable ?? options.length > 8;
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term ? options.filter((o) => o.label.toLowerCase().includes(term)) : options;
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <View style={styles.root}>
      <AppText variant="footnote" weight="600" tone="muted">
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityState={{ disabled: disabled || loading }}
        style={[
          styles.field,
          {
            backgroundColor: theme.colors.inputBg,
            borderColor: error ? theme.colors.danger : theme.colors.border,
            opacity: disabled ? 0.55 : 1,
          },
        ]}
      >
        <AppText
          variant="body"
          tone={selected ? 'default' : 'subtle'}
          numberOfLines={1}
          style={styles.flex}
        >
          {selected?.label ?? placeholder}
        </AppText>
        {loading ? (
          <ActivityIndicator size="small" color={theme.colors.textSubtle} />
        ) : (
          <Ionicons name="chevron-down" size={18} color={theme.colors.textSubtle} />
        )}
      </Pressable>
      {error ? (
        <AppText variant="caption1" tone="danger">
          {error}
        </AppText>
      ) : null}
      <BottomSheet visible={open} onClose={close} title={label}>
        {showSearch ? (
          <View style={styles.search}>
            <SearchField value={query} onChangeText={setQuery} placeholder={searchPlaceholder} />
          </View>
        ) : null}
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.value}
          keyboardShouldPersistTaps="handled"
          style={styles.list}
          renderItem={({ item }) => (
            <ListRow
              title={item.label}
              subtitle={item.description}
              selected={item.value === value}
              trailing={
                item.value === value ? (
                  <Ionicons name="checkmark" size={20} color={theme.colors.primary} />
                ) : undefined
              }
              onPress={() => {
                onChange(item.value);
                close();
              }}
            />
          )}
          ListEmptyComponent={
            <AppText variant="subhead" tone="subtle" style={styles.empty}>
              No matches
            </AppText>
          }
        />
      </BottomSheet>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { gap: 6 },
  field: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: mobileRadius.md,
    paddingHorizontal: mobileSpacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: mobileSpacing.sm,
  },
  flex: { flex: 1 },
  search: { paddingHorizontal: mobileSpacing.lg, paddingBottom: mobileSpacing.sm },
  list: { maxHeight: 420 },
  empty: { textAlign: 'center', padding: mobileSpacing.lg },
});
