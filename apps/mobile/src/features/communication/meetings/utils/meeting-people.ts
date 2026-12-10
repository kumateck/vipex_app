/** Someone in the meeting room, as LiveKit knows them (meetings have no call socket). */
export type MeetingPerson = { id: string; name: string; muted: boolean; isLocal: boolean };

type RoomLike = {
  remoteParticipants: ReadonlyMap<
    string,
    { identity: string; name?: string; isMicrophoneEnabled: boolean }
  >;
};

/** Everyone else in the room in join order, then you. Unnamed people are guests. */
export function meetingPeople(
  room: RoomLike | null,
  me: { id: string; muted: boolean },
): MeetingPerson[] {
  const others = room
    ? [...room.remoteParticipants.values()].map((participant) => ({
        id: participant.identity,
        name: participant.name?.trim() || 'Guest',
        muted: !participant.isMicrophoneEnabled,
        isLocal: false,
      }))
    : [];
  return [...others, { id: me.id, name: 'You', muted: me.muted, isLocal: true }];
}
