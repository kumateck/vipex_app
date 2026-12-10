import { memo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SegmentedControl, type Segment } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import { EMOJI_CATEGORIES } from '../utils/emoji-data';

const SEGMENTS: Segment<string>[] = EMOJI_CATEGORIES.map((category) => ({
  value: category.id,
  label: category.label,
}));

/** Emoji grid shown in place of the keyboard; tapping one inserts it at the cursor. */
export const EmojiPanel = memo(function EmojiPanel({
  onPick,
}: {
  onPick: (emoji: string) => void;
}) {
  const { theme } = useAppearance();
  const [categoryId, setCategoryId] = useState(EMOJI_CATEGORIES[0]!.id);
  const category = EMOJI_CATEGORIES.find((item) => item.id === categoryId) ?? EMOJI_CATEGORIES[0]!;
  return (
    <View style={[styles.panel, { backgroundColor: theme.colors.card }]}>
      <SegmentedControl
        segments={SEGMENTS}
        value={categoryId}
        onChange={setCategoryId}
        label="Emoji category"
      />
      <FlatList
        data={category.emojis as string[]}
        keyExtractor={(item, index) => `${item}-${index}`}
        numColumns={8}
        keyboardShouldPersistTaps="always"
        style={styles.grid}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onPick(item)}
            accessibilityRole="button"
            accessibilityLabel={`Insert ${item}`}
            style={({ pressed }) => [
              styles.cell,
              pressed && { backgroundColor: theme.colors.pressed },
            ]}
          >
            <Text style={styles.emoji}>{item}</Text>
          </Pressable>
        )}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  panel: { height: 280, borderRadius: 16, paddingTop: 8, overflow: 'hidden' },
  grid: { marginTop: 4 },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  emoji: { fontSize: 26 },
});
