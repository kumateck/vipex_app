import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { IncomingCallCard } from './incoming-call-card';
import { MinimizedCall } from './minimized-call';

const noop = () => undefined;

describe('call cards', () => {
  it('announces an incoming call with reachable Decline and Answer buttons', () => {
    const html = renderToStaticMarkup(
      <IncomingCallCard
        name="Prince Demo"
        video={false}
        group={false}
        pending={null}
        error=""
        onAnswer={noop}
        onAnswerWithVideo={noop}
        onDecline={noop}
      />,
    );
    expect(html).toContain('Incoming audio call');
    expect(html).toContain('aria-live="assertive"');
    expect(html).toContain('aria-label="Decline call from Prince Demo"');
    expect(html).toContain('aria-label="Answer audio call from Prince Demo"');
    expect(html).toContain('aria-label="Answer with video, call from Prince Demo"');
    expect(html).toContain('aria-label="Mute ringtone"');
  });

  it('shows Connecting… then Show call and Hang up while minimized', () => {
    const html = renderToStaticMarkup(
      <MinimizedCall
        title="Prince Demo"
        status="Connecting…"
        startedAt={null}
        muted={false}
        canMute={false}
        tracks={[]}
        expand={noop}
        mute={noop}
        leave={noop}
      />,
    );
    expect(html).toContain('Connecting…');
    expect(html).toContain('Show call');
    expect(html).toContain('Hang up');
  });
});
