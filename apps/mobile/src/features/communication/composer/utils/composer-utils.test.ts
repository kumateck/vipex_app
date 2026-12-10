import { describe, expect, test } from 'bun:test';
import { EMOJI_CATEGORIES } from './emoji-data';
import { insertAtSelection } from './insert-text';

describe('composer', () => {
  test('inserts at the cursor and over a selection', () => {
    expect(insertAtSelection('Hello world', { start: 5, end: 5 }, ' 👋')).toEqual({
      text: 'Hello 👋 world',
      selection: { start: 5 + ' 👋'.length, end: 5 + ' 👋'.length },
    });
    expect(insertAtSelection('Hello world', { start: 6, end: 11 }, '🙂').text).toBe('Hello 🙂');
    expect(insertAtSelection('Hi', { start: 99, end: 99 }, '!').text).toBe('Hi!');
  });

  test('has emoji in every category, each one a single emoji', () => {
    expect(EMOJI_CATEGORIES.length).toBeGreaterThan(4);
    for (const category of EMOJI_CATEGORIES) {
      expect(category.emojis.length).toBeGreaterThan(10);
      for (const emoji of category.emojis) expect(emoji.length).toBeLessThanOrEqual(8);
    }
  });
});
