import { sendMail } from '../mailer';

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export type MeetingInvitationEmail = {
  to: string;
  inviteeName: string;
  hostName: string;
  title: string;
  /** Already formatted for people (e.g. "Mon 8 Dec 2026, 10:00 GMT"), or null for "now". */
  when: string | null;
  repeats: string | null;
  link: string;
};

export function buildMeetingInvitationEmail(input: MeetingInvitationEmail) {
  const when = input.when ?? 'Now';
  const subject = `Invitation: ${input.title}${input.when ? ` · ${input.when}` : ''}`;
  const repeats = input.repeats
    ? `<p style="margin:0 0 4px;">Repeats: ${escapeHtml(input.repeats)}</p>`
    : '';
  const html = `
    <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; line-height:1.5;">
      <p>Hi ${escapeHtml(input.inviteeName)},</p>
      <p>${escapeHtml(input.hostName)} invited you to a ViPex meeting.</p>
      <h2 style="margin:16px 0 4px;">${escapeHtml(input.title)}</h2>
      <p style="margin:0 0 4px;">When: ${escapeHtml(when)}</p>
      ${repeats}
      <p style="margin: 20px 0;">
        <a href="${escapeHtml(input.link)}" style="display:inline-block; padding:10px 14px; border-radius:8px; background:#111827; color:#ffffff; text-decoration:none; font-weight:600;">
          Join meeting
        </a>
      </p>
      <p>If the button does not work, copy this link:</p>
      <p><a href="${escapeHtml(input.link)}">${escapeHtml(input.link)}</a></p>
      <p style="color:#6b7280;font-size:12px;">You can join from 10 minutes before the start.</p>
    </div>
  `;
  const text = `Hi ${input.inviteeName},

${input.hostName} invited you to a ViPex meeting.

${input.title}
When: ${when}${input.repeats ? `\nRepeats: ${input.repeats}` : ''}

Join: ${input.link}

You can join from 10 minutes before the start.`;
  return { subject, html, text };
}

export async function sendMeetingInvitationEmail(input: MeetingInvitationEmail) {
  const { subject, html, text } = buildMeetingInvitationEmail(input);
  return sendMail({ to: input.to, subject, html, text });
}
