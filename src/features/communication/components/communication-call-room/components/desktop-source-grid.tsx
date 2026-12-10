import { memo } from 'react';
import type { DesktopScreenSource } from '../utils/desktop-screen-sources';

type Props = {
  title: string;
  sources: DesktopScreenSource[];
  onChoose: (source: DesktopScreenSource) => void;
};

/** One labelled grid of screen or window previews; each preview is a button. */
export const DesktopSourceGrid = memo(function DesktopSourceGrid({
  title,
  sources,
  onChoose,
}: Props) {
  if (!sources.length) return null;
  return (
    <section className="space-y-2" aria-label={title}>
      <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-2">
        {sources.map((source) => (
          <button
            key={source.id}
            type="button"
            onClick={() => onChoose(source)}
            className="border-surface-border hover:border-primary focus-visible:outline-ring group grid gap-1.5 rounded-lg border p-1.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src={source.thumbnail}
              alt=""
              className="bg-muted aspect-video w-full rounded-md object-contain"
            />
            <span className="flex min-w-0 items-center gap-1.5 text-xs">
              {source.icon ? <img src={source.icon} alt="" className="size-4 shrink-0" /> : null}
              <span className="truncate">{source.name}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
});
