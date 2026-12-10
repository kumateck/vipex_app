import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar } from '@mobile/components/ui/v2';
import type { MeetingInvitee } from '../types/meeting.types';

type Props = { hostName: string; invitees: readonly MeetingInvitee[] };

/** The host, then everyone invited; outside guests are marked. */
export const MeetingInviteeList = memo(function MeetingInviteeList({ hostName, invitees }: Props) {
  return (
    <View style={styles.list}>
      <Person name={hostName} note="Host" />
      {invitees.map((invitee) => (
        <Person
          key={invitee.id}
          name={invitee.name}
          note={invitee.isGuest ? (invitee.email ? `Guest · ${invitee.email}` : 'Guest') : null}
        />
      ))}
    </View>
  );
});

function Person({ name, note }: { name: string; note: string | null }) {
  return (
    <View style={styles.person} accessible accessibilityLabel={note ? `${name}, ${note}` : name}>
      <Avatar name={name} size={36} />
      <View style={styles.text}>
        <AppText variant="body" numberOfLines={1}>
          {name}
        </AppText>
        {note ? (
          <AppText variant="footnote" tone="subtle" numberOfLines={1}>
            {note}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1 },
});
