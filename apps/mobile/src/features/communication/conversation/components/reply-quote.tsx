import { memo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { mobileTextStyles } from '@mobile/theme/layout';

/** The quoted message inside a reply; tapping jumps to the original when it is loaded. */
export const ReplyQuote = memo(function ReplyQuote({
  sender,
  body,
  accent,
  textColor,
  background,
  onPress,
}: {
  sender: string;
  body: string;
  accent: string;
  textColor: string;
  background: string;
  onPress: (() => void) | null;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress ?? undefined}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`Reply to ${sender}: ${body}${onPress ? '. Shows the original.' : ''}`}
      style={[styles.quote, { borderLeftColor: accent, backgroundColor: background }]}
    >
      <Text style={[styles.sender, { color: accent }]} numberOfLines={1}>
        {sender}
      </Text>
      <Text style={[styles.body, { color: textColor }]} numberOfLines={2}>
        {body}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  quote: {
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 4,
  },
  sender: { ...mobileTextStyles.caption1, fontWeight: '700' },
  body: { ...mobileTextStyles.caption1, marginTop: 1 },
});
