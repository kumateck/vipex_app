/** Asks before a message notifies people; returns false when the person cancels. */
export function confirmMentionNotifications(
  mentions: { mentionAll: boolean; mentionedUserIds: string[] },
  labelFor: (userId: string) => string,
  confirm: (message: string) => boolean = (message) => window.confirm(message),
) {
  if (mentions.mentionAll) {
    return confirm(
      'This message contains @everyone and will notify everyone in this chat. Continue?',
    );
  }
  if (!mentions.mentionedUserIds.length) return true;
  const labels = mentions.mentionedUserIds.slice(0, 5).map(labelFor);
  const more = mentions.mentionedUserIds.length > labels.length ? ' and others' : '';
  return confirm(`This message will notify: ${labels.join(', ')}${more}. Continue?`);
}
