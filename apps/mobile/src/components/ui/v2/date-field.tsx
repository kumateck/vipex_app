import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { mobileRadius, mobileSpacing } from '@mobile/theme/layout';
import { AppText } from './app-text';
import { BottomSheet } from './bottom-sheet';
import { Button, IconButton } from './button';
import {
  formatDateKey,
  isWithin,
  monthGrid,
  monthLabel,
  parseDateKey,
  shiftMonth,
  todayKey,
  type DateKey,
} from './calendar-utils';

type DateFieldProps = {
  label: string;
  /** The picked day as YYYY-MM-DD, or '' for none. */
  value: DateKey;
  onChange: (value: DateKey) => void;
  min?: DateKey | null;
  max?: DateKey | null;
  placeholder?: string;
  disabled?: boolean;
};

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** A date field that opens a month calendar in a bottom sheet (no native date input). */
export const DateField = memo(function DateField({
  label,
  value,
  onChange,
  min,
  max,
  placeholder = 'Pick a date',
  disabled = false,
}: DateFieldProps) {
  const { theme } = useAppearance();
  const c = theme.colors;
  const [open, setOpen] = useState(false);
  const start = parseDateKey(value) ?? parseDateKey(todayKey())!;
  const [month, setMonth] = useState({ year: start.year, monthIndex: start.monthIndex });
  const today = todayKey();

  const show = () => {
    setMonth({ year: start.year, monthIndex: start.monthIndex });
    setOpen(true);
  };
  const pick = (key: DateKey) => {
    onChange(key);
    setOpen(false);
  };

  return (
    <View style={styles.root}>
      <AppText variant="footnote" weight="600" tone="muted">
        {label}
      </AppText>
      <Pressable
        onPress={show}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatDateKey(value) : placeholder}`}
        style={[
          styles.field,
          { backgroundColor: c.inputBg, borderColor: c.border, opacity: disabled ? 0.55 : 1 },
        ]}
      >
        <Ionicons name="calendar-outline" size={18} color={c.textSubtle} />
        <AppText variant="body" tone={value ? 'default' : 'subtle'} style={styles.flex}>
          {value ? formatDateKey(value) : placeholder}
        </AppText>
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label}>
        <View style={styles.sheet}>
          <View style={styles.monthRow}>
            <IconButton
              icon="chevron-back"
              label="Previous month"
              onPress={() => setMonth((m) => shiftMonth(m.year, m.monthIndex, -1))}
            />
            <AppText variant="headline" accessibilityRole="header">
              {monthLabel(month.year, month.monthIndex)}
            </AppText>
            <IconButton
              icon="chevron-forward"
              label="Next month"
              onPress={() => setMonth((m) => shiftMonth(m.year, m.monthIndex, 1))}
            />
          </View>
          <View style={styles.week}>
            {WEEKDAYS.map((day, index) => (
              <AppText key={index} variant="caption1" tone="subtle" style={styles.cellText}>
                {day}
              </AppText>
            ))}
          </View>
          {monthGrid(month.year, month.monthIndex).map((week, row) => (
            <View key={row} style={styles.week}>
              {week.map((key, col) => {
                if (!key) return <View key={col} style={styles.cell} />;
                const selected = key === value;
                const allowed = isWithin(key, min, max);
                return (
                  <Pressable
                    key={key}
                    disabled={!allowed}
                    onPress={() => pick(key)}
                    accessibilityRole="button"
                    accessibilityLabel={formatDateKey(key)}
                    accessibilityState={{ selected, disabled: !allowed }}
                    style={[
                      styles.cell,
                      styles.day,
                      selected ? { backgroundColor: c.primary } : null,
                      !selected && key === today
                        ? { borderColor: c.primary, borderWidth: 1 }
                        : null,
                    ]}
                  >
                    <AppText
                      variant="subhead"
                      weight={selected ? '700' : '400'}
                      tone={selected ? 'onPrimary' : allowed ? 'default' : 'subtle'}
                      style={!allowed ? styles.off : undefined}
                    >
                      {Number(key.slice(8))}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          ))}
          {isWithin(today, min, max) ? (
            <Button title="Today" variant="secondary" onPress={() => pick(today)} />
          ) : null}
        </View>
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
  sheet: { paddingHorizontal: mobileSpacing.lg, gap: 4 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  cellText: { flex: 1, textAlign: 'center' },
  day: { borderRadius: 22 },
  off: { opacity: 0.4 },
});
