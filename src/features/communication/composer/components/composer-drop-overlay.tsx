import { Upload } from 'lucide-react';

/** Shown while files are dragged over a drop target. */
export function ComposerDropOverlay() {
  return (
    <div
      className="border-primary bg-primary/8 text-primary pointer-events-none absolute inset-1 z-40 grid place-items-center rounded-xl border-2 border-dashed backdrop-blur-[1px]"
      aria-hidden
    >
      <span className="bg-background flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium shadow-sm">
        <Upload className="size-4" />
        Drop files to attach
      </span>
    </div>
  );
}
