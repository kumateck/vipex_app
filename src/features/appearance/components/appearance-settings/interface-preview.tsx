import { memo } from 'react';
import { Badge } from '@/components/ui/badge';
import { useAppearanceSettings } from '../../hooks/use-appearance-settings';

/** A type specimen of the active settings; not a real ERP record. */
export const InterfacePreview = memo(function InterfacePreview() {
  const { uiFontSize, headerFontSize, density, style } = useAppearanceSettings();
  const spacing = density === 'compact' ? 'Compact' : 'Comfortable';

  return (
    <figure className="mb-6" aria-labelledby="appearance-preview-caption">
      <figcaption id="appearance-preview-caption" className="text-muted-foreground mb-2">
        Live preview
      </figcaption>
      <div className="border-surface-border bg-card rounded-lg border p-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Card heading</h3>
          <Badge variant="secondary">{spacing}</Badge>
        </div>
        <p className="text-muted-foreground mt-1 text-sm">
          Body text stays clear, with less space between related details.
        </p>
        <dl className="border-border mt-card grid grid-cols-1 gap-layout border-t pt-card sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Headers</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{headerFontSize} px</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Body</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{uiFontSize} px</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Spacing</dt>
            <dd className="mt-0.5 font-medium">{spacing}</dd>
          </div>
        </dl>
        {style !== 'vipex' ? (
          <p className="text-muted-foreground mt-3 text-xs">
            Font sizes and density apply to the VIPEX style. Other styles use fixed sizes.
          </p>
        ) : null}
      </div>
    </figure>
  );
});
