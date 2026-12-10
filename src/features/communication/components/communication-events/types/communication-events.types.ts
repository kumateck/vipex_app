import type { CommunicationMeeting } from '../../../api/communication.api';

export type RelativeScheduleBucket = 'today' | 'upcoming' | 'previous';

export type CommunicationEventType = 'meeting' | 'audio' | 'video';

export type CommunicationEventStatus = 'scheduled' | 'completed';

export type CommunicationEventItem = CommunicationMeeting & {
  startsAtDate: Date | null;
  inferredType: CommunicationEventType;
  status: CommunicationEventStatus;
  senderName: string;
  participantUserIds: string[];
  participants: string[];
  reminderMinutes: number;
  /** Set for a ViPex meeting (Meetings page); such events open there instead of being edited here. */
  meetingId?: string;
};
