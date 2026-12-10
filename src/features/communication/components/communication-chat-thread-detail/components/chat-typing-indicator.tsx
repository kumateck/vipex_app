import { typingDotStyle } from '../types/communication-chat-thread-detail.types';

/** Incoming-style bubble with bouncing dots and who is typing. */
export function ChatTypingIndicator({ labels }: { labels: string[] }) {
  if (!labels.length) return null;
  const text = `${labels.join(', ')} ${labels.length > 1 ? 'are' : 'is'} typing`;
  return (
    <div className="mt-2.5 flex px-[clamp(0.75rem,5%,4rem)]" role="status" aria-live="polite">
      <div className="bg-bubble-incoming text-bubble-meta shadow-bubble flex items-center gap-2 rounded-lg rounded-tl-none px-3 py-2">
        <span className="flex items-center gap-1" aria-hidden="true">
          {typingDotStyle.map((delay) => (
            <span
              key={delay}
              className="bg-bubble-meta inline-block size-1.5 animate-bounce rounded-full motion-reduce:animate-none"
              style={{ animationDelay: delay }}
            />
          ))}
        </span>
        <span className="text-xs">{text}…</span>
      </div>
    </div>
  );
}
