import { forwardRef, memo, useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileTextStyles } from '@mobile/theme/layout';
import { AppText } from './app-text';

type TextFieldProps = Omit<ComponentProps<typeof TextInput>, 'style' | 'placeholderTextColor'> & {
  label?: string;
  hint?: string;
  error?: string | null;
  /** A password field with a show/hide button. */
  secureToggle?: boolean;
};

/** A labelled text input; the error replaces the hint and is announced. */
export const TextField = memo(
  forwardRef<TextInput, TextFieldProps>(function TextField(
    { label, hint, error, onFocus, onBlur, secureToggle = false, ...props },
    ref,
  ) {
    const { theme } = useAppearance();
    const c = theme.colors;
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);
    return (
      <View style={styles.field}>
        {label ? (
          <AppText variant="footnote" weight="600" tone="muted">
            {label}
          </AppText>
        ) : null}
        <View>
          <TextInput
            ref={ref}
            {...props}
            secureTextEntry={secureToggle ? hidden : props.secureTextEntry}
            accessibilityLabel={props.accessibilityLabel ?? label}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            placeholderTextColor={c.inputPlaceholder}
            maxFontSizeMultiplier={1.6}
            style={[
              styles.input,
              mobileTextStyles.body,
              {
                color: c.inputText,
                backgroundColor: c.inputBg,
                borderColor: error ? c.danger : focused ? c.focus : c.border,
                borderWidth: focused || error ? 1.5 : 1,
              },
              secureToggle ? styles.withToggle : null,
            ]}
          />
          {secureToggle ? (
            <Pressable
              onPress={() => setHidden((value) => !value)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
              style={styles.toggle}
            >
              <Ionicons
                name={hidden ? 'eye-outline' : 'eye-off-outline'}
                size={20}
                color={c.textSubtle}
              />
            </Pressable>
          ) : null}
        </View>
        {error ? (
          <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : hint ? (
          <AppText variant="footnote" tone="subtle">
            {hint}
          </AppText>
        ) : null}
      </View>
    );
  }),
);

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
};

/** Rounded search input with a clear button. */
export const SearchField = memo(function SearchField({
  value,
  onChangeText,
  placeholder = 'Search',
  autoFocus = false,
}: SearchFieldProps) {
  const { colors: c } = useAppearance().theme;
  return (
    <View style={[styles.search, { backgroundColor: c.cardMuted }]}>
      <Ionicons name="search" size={17} color={c.textSubtle} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.inputPlaceholder}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel={placeholder}
        maxFontSizeMultiplier={1.6}
        style={[styles.searchInput, mobileTextStyles.body, { color: c.inputText }]}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={12}
        >
          <Ionicons name="close-circle" size={18} color={c.textSubtle} />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  withToggle: { paddingRight: 48 },
  toggle: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: 6 },
  input: {
    minHeight: 46,
    borderRadius: mobileRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: mobileRadius.pill,
  },
  searchInput: { flex: 1, paddingVertical: 8 },
});
