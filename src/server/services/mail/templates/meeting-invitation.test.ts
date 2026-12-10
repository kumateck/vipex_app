import { describe, expect, test } from 'bun:test';
import { buildMeetingInvitationEmail } from './meeting-invitation';

describe('buildMeetingInvitationEmail', () => {
  const base = {
    to: 'kofi@example.com',
    inviteeName: 'Kofi',
    hostName: 'Ama <Ops>',
    title: 'Dispatch review',
    when: 'Monday 8 December 2026 at 10:00 GMT',
    repeats: 'Every week on Monday',
    link: 'https://app.example.com/meet/abc-defg-hjk?invite=t1',
  };

  test('includes the time, repeat rule and personal link', () => {
    const email = buildMeetingInvitationEmail(base);
    expect(email.subject).toBe('Invitation: Dispatch review · Monday 8 December 2026 at 10:00 GMT');
    expect(email.text).toContain('Repeats: Every week on Monday');
    expect(email.text).toContain(base.link);
  });

  test('escapes names in the HTML and says Now for instant meetings', () => {
    const email = buildMeetingInvitationEmail({ ...base, when: null, repeats: null });
    expect(email.html).toContain('Ama &lt;Ops&gt;');
    expect(email.html).not.toContain('Ama <Ops>');
    expect(email.text).toContain('When: Now');
    expect(email.subject).toBe('Invitation: Dispatch review');
  });
});
