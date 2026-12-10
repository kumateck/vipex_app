import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  AppText,
  Avatar,
  BottomSheet,
  Button,
  SearchField,
  SegmentedControl,
  SkeletonRows,
} from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { useNewCall } from '../hooks/use-new-call';
import type { CallType } from '../types/call.types';
import { MAX_CONFERENCE_INVITEES } from '../utils/conference';

const CALL_TYPES = [
  { value: 'audio' as CallType, label: 'Voice' },
  { value: 'video' as CallType, label: 'Video' },
];

type Props = { visible: boolean; onClose: () => void };

/** Choose colleagues and ring them together, without creating a group chat. */
export const NewCallSheet = memo(function NewCallSheet({ visible, onClose }: Props) {
  const { theme } = useAppearance();
  const state = useNewCall(visible, onClose);
  return (
    <BottomSheet visible={visible} onClose={onClose} title="New call">
      <View style={styles.body}>
        <SegmentedControl
          segments={CALL_TYPES}
          value={state.callType}
          onChange={state.setCallType}
          label="Call type"
        />
        <SearchField
          value={state.search}
          onChangeText={state.setSearch}
          placeholder="Name, branch or location"
        />
        <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
          {state.loading ? <SkeletonRows count={4} /> : null}
          {state.error ? (
            <Button
              title="Could not load colleagues. Retry"
              variant="ghost"
              onPress={state.retry}
            />
          ) : null}
          {state.shown.map((person) => {
            const chosen = state.selected.includes(person.userId);
            const full = !chosen && state.selected.length >= MAX_CONFERENCE_INVITEES;
            const place = [person.branchName, person.locationName].filter(Boolean).join(' · ');
            return (
              <Pressable
                key={person.userId}
                onPress={() => state.toggle(person.userId)}
                disabled={full}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: chosen, disabled: full }}
                accessibilityLabel={[person.name, place].filter(Boolean).join(', ')}
                style={({ pressed }) => [
                  styles.row,
                  chosen && { backgroundColor: theme.colors.selected },
                  pressed && !chosen && { backgroundColor: theme.colors.pressed },
                  full && styles.full,
                ]}
              >
                <Avatar name={person.name} size={40} />
                <View style={styles.text}>
                  <AppText variant="body" numberOfLines={1}>
                    {person.name}
                  </AppText>
                  {place ? (
                    <AppText variant="caption1" tone="subtle" numberOfLines={1}>
                      {place}
                    </AppText>
                  ) : null}
                </View>
                <Ionicons
                  name={chosen ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={chosen ? theme.colors.primary : theme.colors.textSubtle}
                />
              </Pressable>
            );
          })}
          {!state.loading && !state.error && !state.shown.length ? (
            <AppText variant="body" tone="muted" style={styles.none}>
              No eligible colleagues match.
            </AppText>
          ) : null}
        </ScrollView>
        <AppText variant="footnote" tone="muted" accessibilityLiveRegion="polite">
          {state.hint}
        </AppText>
        <Button
          title={state.callType === 'video' ? 'Start video call' : 'Start voice call'}
          icon={state.callType === 'video' ? 'videocam' : 'call'}
          onPress={() => void state.start()}
          disabled={!state.canStart}
          loading={state.starting}
        />
      </View>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12 },
  list: { maxHeight: 340 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 12,
  },
  text: { flex: 1, minWidth: 0 },
  full: { opacity: 0.45 },
  none: { padding: 12, textAlign: 'center' },
});
