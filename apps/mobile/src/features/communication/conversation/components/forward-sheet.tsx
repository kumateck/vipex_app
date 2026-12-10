import { memo, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  AppText,
  Avatar,
  BottomSheet,
  Button,
  SearchField,
  SkeletonRows,
} from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { ForwardControls } from '../hooks/use-forward';
import { MAX_FORWARD_TARGETS } from '../utils/forward';

type Props = { forward: ForwardControls };

/** Choose up to ten of your conversations to send the chosen messages to. */
export const ForwardSheet = memo(function ForwardSheet({ forward }: Props) {
  const { theme } = useAppearance();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const visible = forward.messages.length > 0;
  const count = forward.messages.length;

  const shown = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (forward.targets ?? []).filter(
      (target) => !term || target.label.toLowerCase().includes(term),
    );
  }, [forward.targets, query]);

  const close = () => {
    if (forward.sending) return;
    setChosen([]);
    setQuery('');
    forward.close();
  };

  const toggle = (id: string) =>
    setChosen((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length < MAX_FORWARD_TARGETS
          ? [...current, id]
          : current,
    );

  const send = async () => {
    await forward.submit(chosen);
    setChosen([]);
    setQuery('');
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title={count === 1 ? 'Forward message' : `Forward ${count} messages`}
    >
      <View style={styles.body}>
        <AppText variant="footnote" tone="muted">
          Choose up to {MAX_FORWARD_TARGETS} conversations. Reactions, pins and mentions are not
          copied.
        </AppText>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search conversations" />
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {forward.targets === null ? <SkeletonRows count={4} /> : null}
          {shown.map((target) => {
            const selected = chosen.includes(target.id);
            const full = !selected && chosen.length >= MAX_FORWARD_TARGETS;
            return (
              <Pressable
                key={target.id}
                onPress={() => toggle(target.id)}
                disabled={full}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected, disabled: full }}
                accessibilityLabel={`${target.label}, ${target.kind === 'group' ? 'group' : 'direct chat'}`}
                style={({ pressed }) => [
                  styles.row,
                  selected && { backgroundColor: theme.colors.selected },
                  pressed && !selected && { backgroundColor: theme.colors.pressed },
                  full && styles.full,
                ]}
              >
                <Avatar
                  name={target.label}
                  size={40}
                  shape={target.kind === 'group' ? 'square' : 'circle'}
                />
                <AppText variant="body" numberOfLines={1} style={styles.label}>
                  {target.label}
                </AppText>
                <Ionicons
                  name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={selected ? theme.colors.primary : theme.colors.textSubtle}
                />
              </Pressable>
            );
          })}
          {forward.targets !== null && !shown.length ? (
            <AppText variant="body" tone="muted" style={styles.none}>
              {query.trim() ? 'No conversations match.' : 'You have no other conversations.'}
            </AppText>
          ) : null}
        </ScrollView>
        <Button
          title={chosen.length ? `Forward (${chosen.length})` : 'Forward'}
          onPress={() => void send()}
          disabled={!chosen.length}
          loading={forward.sending}
        />
      </View>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12 },
  list: { maxHeight: 360 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  full: { opacity: 0.5 },
  label: { flex: 1 },
  none: { padding: 8 },
});
