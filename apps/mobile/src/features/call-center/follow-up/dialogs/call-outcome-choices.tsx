import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppText } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing, mobileTextStyles } from '@mobile/theme/layout';

export function CallChoices<T extends string>({
  label,
  choices,
  value,
  onChange,
  disabled,
}: {
  label: string;
  choices: Partial<Record<T, string>>;
  value: T | null;
  onChange: (choice: T) => void;
  disabled: boolean;
}) {
  const { theme } = useAppearance();
  return (
    <View style={styles.fields}>
      <AppText variant="footnote" weight="600" tone="muted">
        {label}
      </AppText>
      {(Object.keys(choices) as T[]).map((key) => {
        const checked = value === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ checked, disabled }}
            disabled={disabled}
            style={[
              styles.choice,
              {
                backgroundColor: checked ? theme.colors.primary : theme.colors.inputBg,
                borderColor: checked ? theme.colors.primary : theme.colors.border,
              },
            ]}
            onPress={() => onChange(key)}
          >
            <Text
              style={[
                styles.label,
                { color: checked ? theme.colors.primaryText : theme.colors.text },
              ]}
            >
              {choices[key]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: mobileSpacing.sm },
  label: { ...mobileTextStyles.body, fontWeight: '600' },
  choice: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: mobileRadius.md,
    paddingHorizontal: mobileSpacing.md,
  },
});
