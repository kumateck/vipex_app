import { memo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppText, Avatar, BottomSheet, Button } from '@mobile/components/ui/v2';
import { useAppearance } from '@mobile/providers/appearance-provider';
import type { useMeetingLobby } from '../hooks/use-meeting-lobby';
import type { MeetingPerson } from '../utils/meeting-people';

type Props = {
  visible: boolean;
  onClose: () => void;
  people: readonly MeetingPerson[];
  lobby: ReturnType<typeof useMeetingLobby>;
};

/** Who is in the room, and for the host, who is waiting to be let in. */
export const MeetingPeopleSheet = memo(function MeetingPeopleSheet({
  visible,
  onClose,
  people,
  lobby,
}: Props) {
  const { theme } = useAppearance();
  return (
    <BottomSheet visible={visible} onClose={onClose} title="People">
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        {lobby.waiting.length ? (
          <View style={styles.section}>
            <AppText variant="subhead" weight="600" accessibilityRole="header">
              Waiting to join ({lobby.waiting.length})
            </AppText>
            {lobby.waiting.map((request) => (
              <View key={request.id} style={styles.row}>
                <Avatar name={request.displayName} size={36} />
                <View style={styles.name}>
                  <AppText variant="body" numberOfLines={1}>
                    {request.displayName}
                  </AppText>
                  <AppText variant="footnote" tone="subtle">
                    {request.isGuest ? 'Guest' : 'Colleague'}
                  </AppText>
                </View>
                <Button
                  title="Decline"
                  size="sm"
                  variant="ghost"
                  disabled={lobby.deciding === request.id}
                  onPress={() => void lobby.decide(request.id, 'declined')}
                />
                <Button
                  title="Admit"
                  size="sm"
                  loading={lobby.deciding === request.id}
                  onPress={() => void lobby.decide(request.id, 'admitted')}
                />
              </View>
            ))}
          </View>
        ) : null}
        <View style={styles.section}>
          <AppText variant="subhead" weight="600" accessibilityRole="header">
            In the meeting ({people.length})
          </AppText>
          {people.map((person) => (
            <View key={person.id} style={styles.row}>
              <Avatar name={person.name} size={36} />
              <AppText variant="body" numberOfLines={1} style={styles.name}>
                {person.name}
              </AppText>
              {person.muted ? (
                <Ionicons
                  name="mic-off"
                  size={18}
                  color={theme.colors.textSubtle}
                  accessibilityLabel="Muted"
                />
              ) : null}
            </View>
          ))}
        </View>
      </ScrollView>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  scroll: { maxHeight: 460 },
  body: { gap: 20, paddingHorizontal: 20, paddingBottom: 8 },
  section: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flex: 1 },
});
