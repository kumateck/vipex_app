import type { ImageTransform } from '../hooks/use-image-transform';
import type { ImageDetail } from '../types';

/** Side panel: file name, pixel size and any extra details the caller passes. */
export function ImageInformation({
  name,
  view,
  details,
}: {
  name: string;
  view: ImageTransform;
  details?: ImageDetail[];
}) {
  const rows: ImageDetail[] = [
    { label: 'File name', value: name },
    {
      label: 'Dimensions',
      value: view.loaded ? `${view.image.width} × ${view.image.height} pixels` : 'Loading…',
    },
    ...(details ?? []),
  ];
  return (
    <aside
      aria-label="Image information"
      className="border-border w-60 shrink-0 overflow-y-auto border-l p-5 lg:w-72 lg:p-6"
    >
      <h2 className="mb-4 text-base font-semibold">Information</h2>
      <dl className="space-y-4">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-muted-foreground text-xs">{row.label}</dt>
            <dd className="mt-1 text-sm break-words">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground mt-8 text-xs">
        Rotating changes this preview only. Downloads keep the original image.
      </p>
    </aside>
  );
}
