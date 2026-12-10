import type { LucideProps } from 'lucide-react';
import { ICON_REGISTRY, type LucideIconProps } from './icon-registry';

export type { LucideIconProps };

export interface IconProps extends LucideProps {
  name: LucideIconProps;
}

/** Renders a lucide icon by name. Names are limited to `ICON_REGISTRY`. */
export function Icon({ name, ...props }: IconProps) {
  const LucideIcon = ICON_REGISTRY[name];

  return <LucideIcon {...props} />;
}
