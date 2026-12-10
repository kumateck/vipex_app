/** A small curated emoji set for the composer picker: plain Unicode text, no remote assets. */
export type EmojiCategory = { id: string; label: string; emojis: readonly string[] };

/** Older symbol code points need U+FE0F to render as colour emoji instead of text glyphs. */
function withPresentation(emoji: string) {
  return emoji.length === 1 && emoji.charCodeAt(0) < 0x3300 ? `${emoji}️` : emoji;
}

export function splitEmojis(value: string) {
  return Array.from(new Intl.Segmenter().segment(value), (part) => withPresentation(part.segment));
}

export const EMOJI_CATEGORIES: readonly EmojiCategory[] = [
  {
    id: 'smileys',
    label: 'Smileys',
    emojis: splitEmojis(
      '😀😃😄😁😆😅😂🤣🙂🙃😉😊😇🥰😍🤩😘😋😛😜🤪🤗🤭🤫🤔🤐🤨😐😑😶😏😒🙄😬😌😔😴😷🤒🤕🥵🥶🤯🤠🥳😎🤓🧐😕😟🙁😮😲😳🥺😢😭😱😩😫🥱😤😡',
    ),
  },
  {
    id: 'gestures',
    label: 'Gestures',
    emojis: splitEmojis(
      '👋🤚✋🖖👌🤌🤏✌🤞🤟🤘🤙👈👉👆👇☝👍👎✊👊👏🙌👐🤲🤝🙏💪🫶👀🙋🙆🙅🤷🤦💁🙇',
    ),
  },
  {
    id: 'symbols',
    label: 'Hearts and symbols',
    emojis: splitEmojis('❤🧡💛💚💙💜🖤🤍💔💕💯🔥✨⭐🌟⚡🎉🎊🏆🥇✅☑✔❌❗❓⚠📌📍🔔'),
  },
  {
    id: 'work',
    label: 'Work and logistics',
    emojis: splitEmojis(
      '💼📦📫📬📮🚚🚛🚐🛵✈🚢🏭🏬🏢📁📄📝📊📈📉📅🗓📎✂📋💻🖥📱☎📞📧🔒🔑💡⏰⏳☕',
    ),
  },
  {
    id: 'food',
    label: 'Food and drink',
    emojis: splitEmojis('🍎🍊🍋🍌🍉🍇🍓🍍🥥🥑🍅🌽🥕🍞🧀🍳🍔🍟🍕🌮🍜🍲🍛🍣🍚🍰🎂🍪🍫🍿🥤🍺🍷'),
  },
  {
    id: 'places',
    label: 'Travel and places',
    emojis: splitEmojis('🚗🚕🚌🚑🚓🏍🚲🚀⛵🏠🏥🏦🏫🏝🌍🌎🌏🗺🌅🌇🌃🌧⛅☀🌙❄☔🌈'),
  },
];
